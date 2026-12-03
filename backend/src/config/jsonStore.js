/**
 * SmartPPE — Warden's Eye: Zero-Dependency In-Memory + Local JSON File Document Store
 * (`backend/src/config/jsonStore.js`)
 *
 * Completely replaces MongoDB / Mongoose connections so the entire application runs
 * standalone with zero external database processes or network URIs, persisting all
 * collections atomically to `backend/data/store.json` (and pure in-memory during tests).
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const HEX24_RE = /^[0-9a-fA-F]{24}$/;

class ObjectId {
  constructor(value) {
    if (value instanceof ObjectId) {
      this._str = value._str;
    } else if (typeof value === 'string' && HEX24_RE.test(value)) {
      this._str = value.toLowerCase();
    } else if (value === undefined || value === null) {
      this._str = crypto.randomBytes(12).toString('hex');
    } else {
      throw new CastError('ObjectId', value, '_id');
    }
  }
  toString() {
    return this._str;
  }
  valueOf() {
    return this._str;
  }
  toJSON() {
    return this._str;
  }
  equals(other) {
    if (!other) return false;
    return this._str === String(other).toLowerCase();
  }
  static isValid(val) {
    if (!val) return false;
    if (val instanceof ObjectId) return true;
    if (typeof val === 'string') return HEX24_RE.test(val);
    return false;
  }
}

class CastError extends Error {
  constructor(kind, value, pathName) {
    super(`Cast to ${kind} failed for value "${value}" at path "${pathName}"`);
    this.name = 'CastError';
    this.kind = kind;
    this.value = value;
    this.path = pathName;
  }
}

class ValidationError extends Error {
  constructor(errors = {}) {
    const first = Object.values(errors)[0];
    super(first ? first.message : 'Validation failed');
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

class Schema {
  constructor(definition = {}, options = {}) {
    this.definition = definition;
    this.options = options;
    this.indexes = [];
    this.virtuals = new Map();
    this.preHooks = [];
    this.methods = {};
    this.statics = {};
    this.paths = {};

    for (const [field, rawSpec] of Object.entries(definition)) {
      const spec = normalizeFieldSpec(rawSpec);
      this.paths[field] = spec;
      if (spec.unique) {
        this.indexes.push({ fields: { [field]: 1 }, options: { unique: true, sparse: Boolean(spec.sparse) } });
      }
    }
  }

  index(fields, options = {}) {
    this.indexes.push({ fields, options });
    return this;
  }

  virtual(name) {
    const entry = this.virtuals.get(name) || {};
    this.virtuals.set(name, entry);
    return {
      get: (fn) => {
        entry.get = fn;
        return this;
      },
      set: (fn) => {
        entry.set = fn;
        return this;
      },
    };
  }

  pre(hook, fn) {
    this.preHooks.push({ hook, fn });
    return this;
  }
}

Schema.Types = {
  ObjectId,
  Mixed: 'Mixed',
};

const normalizeFieldSpec = (raw) => {
  if (Array.isArray(raw)) {
    return { type: Array, itemSpec: raw[0] ? normalizeFieldSpec(raw[0]) : null };
  }
  if (raw === String || raw === Number || raw === Boolean || raw === Date || raw === ObjectId || raw === 'Mixed') {
    return { type: raw };
  }
  if (raw && typeof raw === 'object' && ('type' in raw || 'enum' in raw || 'default' in raw || 'required' in raw)) {
    return { ...raw };
  }
  return { type: 'Mixed', nested: raw };
};

// ── Global Store State ──────────────────────────────────────────────────────

const models = {};
const collectionsData = {}; // collectionName -> Array<plainObject>
let readyState = 0;
let persistFilePath = null;
let flushTimer = null;

const getStoreFilePath = () => {
  if (process.env.NODE_ENV === 'test') return null;
  if (persistFilePath) return persistFilePath;
  const rel = process.env.DATA_STORE_PATH || 'data/store.json';
  return path.resolve(__dirname, '../../', rel);
};

const serializeValue = (val) => {
  if (val === null || val === undefined) return val;
  if (val instanceof ObjectId) return val.toString();
  if (val instanceof Date) return { __date__: val.toISOString() };
  if (Array.isArray(val)) return val.map(serializeValue);
  if (typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (typeof v !== 'function' && v !== undefined) out[k] = serializeValue(v);
    }
    return out;
  }
  return val;
};

const deserializeValue = (val) => {
  if (val === null || val === undefined) return val;
  if (Array.isArray(val)) return val.map(deserializeValue);
  if (typeof val === 'object') {
    if (Object.keys(val).length === 1 && typeof val.__date__ === 'string') {
      return new Date(val.__date__);
    }
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = deserializeValue(v);
    }
    return out;
  }
  return val;
};

const cloneDeep = (val) => {
  if (val === null || val === undefined) return val;
  if (val instanceof Date) return new Date(val.getTime());
  if (val instanceof ObjectId) return val.toString();
  if (Array.isArray(val)) return val.map(cloneDeep);
  if (typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (typeof v !== 'function') out[k] = cloneDeep(v);
    }
    return out;
  }
  return val;
};

const flushToDiskSync = () => {
  const filePath = getStoreFilePath();
  if (!filePath) return;
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const payload = {};
    for (const [name, rows] of Object.entries(collectionsData)) {
      payload[name] = rows.map(serializeValue);
    }
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf-8');
    fs.renameSync(tmp, filePath);
  } catch (_e) {}
};

const scheduleFlush = () => {
  const filePath = getStoreFilePath();
  if (!filePath) return;
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushToDiskSync();
  }, 150);
  if (flushTimer.unref) flushTimer.unref();
};

const loadFromDiskSync = () => {
  const filePath = getStoreFilePath();
  if (!filePath || !fs.existsSync(filePath)) return;
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [name, rows] of Object.entries(parsed)) {
        if (Array.isArray(rows)) {
          collectionsData[name] = rows.map(deserializeValue);
        }
      }
    }
  } catch (_e) {}
};

// ── Query Matching & Update Helpers ─────────────────────────────────────────

const getNested = (obj, dotPath) => {
  if (!obj || typeof obj !== 'object') return undefined;
  if (dotPath in obj) return obj[dotPath];
  const parts = String(dotPath).split('.');
  let cur = obj;
  for (const p of parts) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[p];
  }
  return cur;
};

const setNested = (obj, dotPath, value) => {
  const parts = String(dotPath).split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (!cur[p] || typeof cur[p] !== 'object') cur[p] = {};
    cur = cur[p];
  }
  cur[parts[parts.length - 1]] = value;
};

const normCmp = (val) => {
  if (val instanceof ObjectId) return val.toString();
  if (val instanceof Date) return val.getTime();
  if (val && typeof val === 'object' && val._id) return String(val._id);
  return val;
};

const valuesEqual = (a, b) => {
  if (a === b) return true;
  if (a === null || a === undefined || b === null || b === undefined) {
    return (a === null || a === undefined) && (b === null || b === undefined);
  }
  if (b instanceof RegExp) return b.test(String(a));
  const na = normCmp(a);
  const nb = normCmp(b);
  if (na === nb) return true;
  if (typeof na === 'string' && typeof nb === 'string' && HEX24_RE.test(na) && HEX24_RE.test(nb)) {
    return na.toLowerCase() === nb.toLowerCase();
  }
  return false;
};

const matchCondition = (docVal, cond) => {
  if (cond instanceof RegExp) return cond.test(String(docVal ?? ''));
  if (cond instanceof Date || cond instanceof ObjectId) return valuesEqual(docVal, cond);

  if (cond !== null && typeof cond === 'object' && !Array.isArray(cond)) {
    const keys = Object.keys(cond);
    const hasOp = keys.some((k) => k.startsWith('$'));
    if (hasOp) {
      for (const [op, opVal] of Object.entries(cond)) {
        if (op === '$eq') {
          if (!valuesEqual(docVal, opVal)) return false;
        } else if (op === '$ne') {
          if (valuesEqual(docVal, opVal)) return false;
        } else if (op === '$in') {
          const list = Array.isArray(opVal) ? opVal : [];
          if (Array.isArray(docVal)) {
            if (!docVal.some((dv) => list.some((lv) => valuesEqual(dv, lv)))) return false;
          } else if (!list.some((lv) => valuesEqual(docVal, lv))) {
            return false;
          }
        } else if (op === '$nin') {
          const list = Array.isArray(opVal) ? opVal : [];
          if (Array.isArray(docVal)) {
            if (docVal.some((dv) => list.some((lv) => valuesEqual(dv, lv)))) return false;
          } else if (list.some((lv) => valuesEqual(docVal, lv))) {
            return false;
          }
        } else if (op === '$gt') {
          if (docVal === null || docVal === undefined || !(normCmp(docVal) > normCmp(opVal))) return false;
        } else if (op === '$gte') {
          if (docVal === null || docVal === undefined || !(normCmp(docVal) >= normCmp(opVal))) return false;
        } else if (op === '$lt') {
          if (docVal === null || docVal === undefined || !(normCmp(docVal) < normCmp(opVal))) return false;
        } else if (op === '$lte') {
          if (docVal === null || docVal === undefined || !(normCmp(docVal) <= normCmp(opVal))) return false;
        } else if (op === '$exists') {
          const exists = docVal !== undefined;
          if (Boolean(opVal) !== exists) return false;
        } else if (op === '$regex') {
          const flags = cond.$options || '';
          const re = opVal instanceof RegExp ? opVal : new RegExp(opVal, flags);
          if (!re.test(String(docVal ?? ''))) return false;
        } else if (op === '$options') {
          continue;
        } else if (op === '$type') {
          if (opVal === 'string' && typeof docVal !== 'string') return false;
          if (opVal === 'objectId' && !ObjectId.isValid(docVal)) return false;
        }
      }
      return true;
    }
  }

  if (Array.isArray(docVal) && !Array.isArray(cond)) {
    return docVal.some((item) => valuesEqual(item, cond));
  }
  return valuesEqual(docVal, cond);
};

const matchesFilter = (doc, filter = {}) => {
  if (!filter || typeof filter !== 'object') return true;
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$and') {
      if (!Array.isArray(cond) || !cond.every((sub) => matchesFilter(doc, sub))) return false;
    } else if (key === '$or') {
      if (!Array.isArray(cond) || !cond.some((sub) => matchesFilter(doc, sub))) return false;
    } else if (key === '$nor') {
      if (Array.isArray(cond) && cond.some((sub) => matchesFilter(doc, sub))) return false;
    } else {
      const docVal = getNested(doc, key);
      if (!matchCondition(docVal, cond)) return false;
    }
  }
  return true;
};

// ── Schema Coercion, Validation & Unique Index Enforcement ──────────────────

const coerceAndValidate = (schema, rawDoc, { isUpdate = false } = {}) => {
  const doc = cloneDeep(rawDoc || {});
  const errors = {};
  const now = new Date();

  if (!isUpdate) {
    if (!doc._id) {
      doc._id = new ObjectId().toString();
    } else if (doc._id instanceof ObjectId) {
      doc._id = doc._id.toString();
    } else if (typeof doc._id === 'string') {
      doc._id = doc._id.toLowerCase();
    }
    if (schema.options.timestamps) {
      if (!doc.createdAt) doc.createdAt = now;
      if (!doc.updatedAt) doc.updatedAt = now;
    }
  }

  for (const [field, spec] of Object.entries(schema.paths)) {
    let val = doc[field];

    if (val === undefined && !isUpdate && 'default' in spec) {
      val = typeof spec.default === 'function' ? spec.default() : cloneDeep(spec.default);
      doc[field] = val;
    }

    if (val === undefined && isUpdate) continue;

    // Type coercion
    if (val !== null && val !== undefined) {
      if (spec.type === String) {
        val = String(val);
        if (spec.trim) val = val.trim();
        if (spec.lowercase) val = val.toLowerCase();
        if (spec.uppercase) val = val.toUpperCase();
        doc[field] = val;
      } else if (spec.type === Number) {
        const num = Number(val);
        if (Number.isNaN(num)) {
          errors[field] = { path: field, message: `Cast to Number failed for field '${field}'` };
          continue;
        }
        val = num;
        doc[field] = val;
      } else if (spec.type === Boolean) {
        val = Boolean(val);
        doc[field] = val;
      } else if (spec.type === Date) {
        val = val instanceof Date ? val : new Date(val);
        doc[field] = val;
      } else if (spec.type === ObjectId) {
        if (val instanceof ObjectId) {
          val = val.toString();
        } else if (typeof val === 'object' && val._id) {
          val = String(val._id);
        } else if (typeof val === 'string') {
          if (!ObjectId.isValid(val)) {
            throw new CastError('ObjectId', val, field);
          }
          val = val.toLowerCase();
        }
        doc[field] = val;
      } else if (spec.type === Array && !Array.isArray(val)) {
        val = [val];
        doc[field] = val;
      }
    }

    // Required check
    const reqSpec = spec.required;
    const isRequired = Array.isArray(reqSpec) ? Boolean(reqSpec[0]) : Boolean(reqSpec);
    const reqMsg = Array.isArray(reqSpec) ? reqSpec[1] : `Path \`${field}\` is required.`;
    if (isRequired && (val === undefined || val === null || val === '')) {
      errors[field] = { path: field, message: reqMsg };
      continue;
    }

    if (val === undefined || val === null) continue;

    // Enum check
    if (spec.enum) {
      const enumVals = Array.isArray(spec.enum) ? spec.enum : spec.enum.values;
      const enumMsg = (!Array.isArray(spec.enum) && spec.enum.message) || `Invalid value for ${field}`;
      if (Array.isArray(enumVals) && !enumVals.includes(val)) {
        errors[field] = { path: field, message: enumMsg };
      }
    }

    // String length & regex checks
    if (typeof val === 'string') {
      if (spec.minlength) {
        const minL = Array.isArray(spec.minlength) ? spec.minlength[0] : spec.minlength;
        const msg = Array.isArray(spec.minlength) ? spec.minlength[1] : `${field} is shorter than minimum length ${minL}`;
        if (val.length < minL) errors[field] = { path: field, message: msg };
      }
      if (spec.maxlength) {
        const maxL = Array.isArray(spec.maxlength) ? spec.maxlength[0] : spec.maxlength;
        const msg = Array.isArray(spec.maxlength) ? spec.maxlength[1] : `${field} exceeds maximum length ${maxL}`;
        if (val.length > maxL) errors[field] = { path: field, message: msg };
      }
      if (spec.match) {
        const re = Array.isArray(spec.match) ? spec.match[0] : spec.match;
        const msg = Array.isArray(spec.match) ? spec.match[1] : `${field} does not match required format`;
        if (re instanceof RegExp && !re.test(val)) errors[field] = { path: field, message: msg };
      }
    }

    // Number min / max checks
    if (typeof val === 'number') {
      if (spec.min !== undefined) {
        const minV = Array.isArray(spec.min) ? spec.min[0] : spec.min;
        const msg = Array.isArray(spec.min) ? spec.min[1] : `${field} must be >= ${minV}`;
        if (val < minV) errors[field] = { path: field, message: msg };
      }
      if (spec.max !== undefined) {
        const maxV = Array.isArray(spec.max) ? spec.max[0] : spec.max;
        const msg = Array.isArray(spec.max) ? spec.max[1] : `${field} must be <= ${maxV}`;
        if (val > maxV) errors[field] = { path: field, message: msg };
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError(errors);
  }
  return doc;
};

const checkUniqueIndexes = (collectionName, schema, candidateDoc, excludeId = null) => {
  const rows = collectionsData[collectionName] || [];
  for (const idx of schema.indexes) {
    if (!idx.options || !idx.options.unique) continue;

    if (idx.options.partialFilterExpression) {
      if (!matchesFilter(candidateDoc, idx.options.partialFilterExpression)) continue;
    }

    const keys = Object.keys(idx.fields);
    const allNullish = keys.every((k) => {
      const v = getNested(candidateDoc, k);
      return v === null || v === undefined;
    });
    if ((idx.options.sparse || idx.options.partialFilterExpression) && allNullish) continue;

    const dup = rows.find((existing) => {
      if (excludeId && String(existing._id) === String(excludeId)) return false;
      if (idx.options.partialFilterExpression && !matchesFilter(existing, idx.options.partialFilterExpression)) {
        return false;
      }
      return keys.every((k) => valuesEqual(getNested(existing, k), getNested(candidateDoc, k)));
    });

    if (dup) {
      const err = new Error(`E11000 duplicate key error collection: ${collectionName} index: ${keys.join('_')}`);
      err.code = 11000;
      err.keyPattern = idx.fields;
      err.keyValue = Object.fromEntries(keys.map((k) => [k, getNested(candidateDoc, k)]));
      throw err;
    }
  }
};

// ── Document & Query Classes ────────────────────────────────────────────────

const applySelectProjection = (obj, schema, selectStr) => {
  const out = cloneDeep(obj);
  const hiddenByDefault = new Set();
  for (const [k, spec] of Object.entries(schema.paths)) {
    if (spec.select === false) hiddenByDefault.add(k);
  }

  if (!selectStr) {
    for (const h of hiddenByDefault) delete out[h];
    return out;
  }

  const tokens =
    typeof selectStr === 'string'
      ? selectStr.trim().split(/\s+/).filter(Boolean)
      : Object.entries(selectStr).map(([k, v]) => (v ? k : `-${k}`));

  const plusFields = tokens.filter((t) => t.startsWith('+')).map((t) => t.slice(1));
  const minusFields = tokens.filter((t) => t.startsWith('-')).map((t) => t.slice(1));
  const includeFields = tokens.filter((t) => !t.startsWith('+') && !t.startsWith('-'));

  if (includeFields.length > 0) {
    const keep = new Set(['_id', ...includeFields, ...plusFields]);
    for (const key of Object.keys(out)) {
      if (!keep.has(key)) delete out[key];
    }
  } else {
    for (const h of hiddenByDefault) {
      if (!plusFields.includes(h)) delete out[h];
    }
    for (const m of minusFields) delete out[m];
  }
  return out;
};

const wrapDocument = (ModelClass, rawData, selectSpec = null, populatedMap = {}) => {
  if (!rawData) return null;
  const schema = ModelClass.schema;
  const data = applySelectProjection(rawData, schema, selectSpec);
  const doc = Object.assign(Object.create(ModelClass.docProto), data);

  for (const [pField, pVal] of Object.entries(populatedMap)) {
    doc[pField] = pVal;
  }

  Object.defineProperty(doc, '$__model', { value: ModelClass, enumerable: false });
  Object.defineProperty(doc, '$__rawId', { value: String(rawData._id), enumerable: false });

  // Attach virtual getters (such as zoneId, workerId, incidentId, userId, id)
  if (!('id' in doc)) {
    Object.defineProperty(doc, 'id', {
      get() {
        return this._id ? String(this._id) : undefined;
      },
      enumerable: false,
      configurable: true,
    });
  }
  for (const [vName, vDef] of schema.virtuals.entries()) {
    if (vDef.get && !(vName in doc)) {
      Object.defineProperty(doc, vName, {
        get: vDef.get,
        enumerable: false,
        configurable: true,
      });
    }
  }
  // Common auto-virtual from toJSON transform if model didn't explicitly declare virtual
  if (schema.options.toJSON && typeof schema.options.toJSON.transform === 'function') {
    const sample = { _id: doc._id };
    try {
      schema.options.toJSON.transform(doc, sample);
      for (const k of Object.keys(sample)) {
        if (k.endsWith('Id') && !(k in doc)) {
          Object.defineProperty(doc, k, {
            get() {
              return this._id ? String(this._id) : undefined;
            },
            enumerable: false,
            configurable: true,
          });
        }
      }
    } catch (_e) {}
  }

  return doc;
};

const resolvePopulates = (ModelClass, rawDoc, populates = []) => {
  const populatedMap = {};
  for (const pop of populates) {
    const pathName = typeof pop === 'string' ? pop : pop.path;
    const selectStr = typeof pop === 'object' ? pop.select : pop.select;
    const spec = ModelClass.schema.paths[pathName];
    const refModelName = (typeof pop === 'object' && pop.model) || (spec && spec.ref);
    if (!refModelName || !models[refModelName]) continue;
    const RefModel = models[refModelName];
    const refVal = rawDoc[pathName];
    if (!refVal) {
      populatedMap[pathName] = null;
      continue;
    }
    const targetId = typeof refVal === 'object' && refVal._id ? String(refVal._id) : String(refVal);
    const foundRaw = (collectionsData[RefModel.collectionName] || []).find(
      (r) => String(r._id) === targetId
    );
    populatedMap[pathName] = foundRaw ? wrapDocument(RefModel, foundRaw, selectStr || null) : null;
  }
  return populatedMap;
};

class Query {
  constructor(ModelClass, op, filter, options = {}) {
    this.ModelClass = ModelClass;
    this.op = op;
    this.filter = filter || {};
    this.options = options;
    this._sort = null;
    this._skip = 0;
    this._limit = null;
    this._select = null;
    this._populates = [];
    this._lean = false;
  }

  sort(s) {
    this._sort = s;
    return this;
  }
  skip(n) {
    this._skip = Math.max(0, Number(n) || 0);
    return this;
  }
  limit(n) {
    this._limit = Number(n);
    return this;
  }
  select(s) {
    this._select = s;
    return this;
  }
  populate(pathOrObj, select) {
    if (typeof pathOrObj === 'string') {
      this._populates.push({ path: pathOrObj, select });
    } else if (pathOrObj && typeof pathOrObj === 'object') {
      this._populates.push(pathOrObj);
    }
    return this;
  }
  lean() {
    this._lean = true;
    return this;
  }

  async exec() {
    const ModelClass = this.ModelClass;
    const rows = collectionsData[ModelClass.collectionName] || [];

    if (this.op === 'findById' && this.filter._id !== undefined) {
      if (!ObjectId.isValid(this.filter._id)) {
        throw new CastError('ObjectId', this.filter._id, '_id');
      }
    }

    let matched = rows.filter((r) => matchesFilter(r, this.filter));

    if (this._sort) {
      const sortObj =
        typeof this._sort === 'string'
          ? Object.fromEntries(
              this._sort
                .trim()
                .split(/\s+/)
                .map((t) => (t.startsWith('-') ? [t.slice(1), -1] : [t, 1]))
            )
          : this._sort;
      const entries = Object.entries(sortObj);
      matched = [...matched].sort((a, b) => {
        for (const [k, dir] of entries) {
          const av = normCmp(getNested(a, k));
          const bv = normCmp(getNested(b, k));
          if (av === bv) continue;
          if (av === undefined || av === null) return dir > 0 ? -1 : 1;
          if (bv === undefined || bv === null) return dir > 0 ? 1 : -1;
          if (av < bv) return dir > 0 ? -1 : 1;
          if (av > bv) return dir > 0 ? 1 : -1;
        }
        return 0;
      });
    }

    if (this._skip > 0) matched = matched.slice(this._skip);
    if (this._limit !== null && this._limit >= 0) matched = matched.slice(0, this._limit);

    const hydrate = (raw) => {
      if (!raw) return null;
      const popMap = resolvePopulates(ModelClass, raw, this._populates);
      if (this._lean) {
        const plain = applySelectProjection(raw, ModelClass.schema, this._select);
        for (const [k, v] of Object.entries(popMap)) {
          plain[k] = v ? applySelectProjection(v, v.$__model.schema, null) : null;
        }
        return plain;
      }
      return wrapDocument(ModelClass, raw, this._select, popMap);
    };

    if (this.op === 'findOne' || this.op === 'findById') {
      return hydrate(matched[0] || null);
    }
    return matched.map(hydrate);
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
  catch(reject) {
    return this.exec().catch(reject);
  }
}

const applyUpdateOps = (target, update = {}, { isInsert = false } = {}) => {
  const hasOperators = Object.keys(update).some((k) => k.startsWith('$'));
  if (!hasOperators) {
    for (const [k, v] of Object.entries(update)) {
      if (k !== '_id') setNested(target, k, cloneDeep(v));
    }
    return target;
  }
  if (update.$set) {
    for (const [k, v] of Object.entries(update.$set)) {
      if (k !== '_id' || isInsert) setNested(target, k, cloneDeep(v));
    }
  }
  if (isInsert && update.$setOnInsert) {
    for (const [k, v] of Object.entries(update.$setOnInsert)) {
      setNested(target, k, cloneDeep(v));
    }
  }
  if (update.$inc) {
    for (const [k, v] of Object.entries(update.$inc)) {
      const cur = Number(getNested(target, k) || 0);
      setNested(target, k, cur + Number(v));
    }
  }
  if (update.$unset) {
    for (const k of Object.keys(update.$unset)) {
      delete target[k];
    }
  }
  if (update.$push) {
    for (const [k, v] of Object.entries(update.$push)) {
      const arr = Array.isArray(getNested(target, k)) ? getNested(target, k) : [];
      arr.push(cloneDeep(v));
      setNested(target, k, arr);
    }
  }
  return target;
};

// ── Model Factory ───────────────────────────────────────────────────────────

const createModel = (name, schema) => {
  const collectionName = `${name.toLowerCase()}s`;
  if (!collectionsData[collectionName]) collectionsData[collectionName] = [];

  class JsonModel {
    constructor(data = {}) {
      const prepared = coerceAndValidate(schema, data, { isUpdate: false });
      Object.assign(this, prepared);
      Object.defineProperty(this, '$__model', { value: JsonModel, enumerable: false });
      Object.defineProperty(this, '$__rawId', { value: String(prepared._id), enumerable: false });
    }
  }

  JsonModel.modelName = name;
  JsonModel.collectionName = collectionName;
  JsonModel.schema = schema;

  const docProto = {
    async save() {
      const rows = collectionsData[collectionName];
      const rawId = String(this._id || this.$__rawId);
      const idx = rows.findIndex((r) => String(r._id) === rawId);

      // Extract plain storable fields (preserving untouched hidden fields like passwordHash on existing doc)
      const baseExisting = idx >= 0 ? cloneDeep(rows[idx]) : {};
      for (const [k, v] of Object.entries(this)) {
        if (k.startsWith('$') || typeof v === 'function') continue;
        // If populated sub-document was attached, store its _id back
        const spec = schema.paths[k];
        if (spec && spec.type === ObjectId && v && typeof v === 'object' && v._id) {
          baseExisting[k] = String(v._id);
        } else {
          baseExisting[k] = cloneDeep(v);
        }
      }
      if (schema.options.timestamps) {
        if (!baseExisting.createdAt) baseExisting.createdAt = new Date();
        baseExisting.updatedAt = new Date();
      }

      const validated = coerceAndValidate(schema, baseExisting, { isUpdate: false });
      checkUniqueIndexes(collectionName, schema, validated, idx >= 0 ? rawId : null);

      if (idx >= 0) {
        rows[idx] = validated;
      } else {
        rows.push(validated);
      }
      this.updatedAt = validated.updatedAt;
      this.createdAt = validated.createdAt;
      scheduleFlush();
      return this;
    },

    toObject() {
      const ret = {};
      for (const [k, v] of Object.entries(this)) {
        if (k.startsWith('$') || typeof v === 'function') continue;
        ret[k] = v && typeof v.toObject === 'function' ? v.toObject() : cloneDeep(v);
      }
      if (schema.options.toObject && typeof schema.options.toObject.transform === 'function') {
        return schema.options.toObject.transform(this, ret) || ret;
      }
      return ret;
    },

    toJSON() {
      const ret = {};
      for (const [k, v] of Object.entries(this)) {
        if (k.startsWith('$') || typeof v === 'function') continue;
        if (v && typeof v.toJSON === 'function' && !(v instanceof Date)) {
          ret[k] = v.toJSON();
        } else {
          ret[k] = cloneDeep(v);
        }
      }
      if (schema.options.toJSON && typeof schema.options.toJSON.transform === 'function') {
        return schema.options.toJSON.transform(this, ret) || ret;
      }
      return ret;
    },

    async populate(pathOrArr, select) {
      const list = Array.isArray(pathOrArr)
        ? pathOrArr
        : [typeof pathOrArr === 'string' ? { path: pathOrArr, select } : pathOrArr];
      const popMap = resolvePopulates(JsonModel, this, list);
      for (const [k, v] of Object.entries(popMap)) {
        this[k] = v;
      }
      return this;
    },

    async deleteOne() {
      const rows = collectionsData[collectionName];
      const rawId = String(this._id || this.$__rawId);
      const idx = rows.findIndex((r) => String(r._id) === rawId);
      if (idx >= 0) {
        rows.splice(idx, 1);
        scheduleFlush();
        return { deletedCount: 1 };
      }
      return { deletedCount: 0 };
    },
  };
  Object.assign(docProto, schema.methods);
  JsonModel.docProto = docProto;
  Object.setPrototypeOf(JsonModel.prototype, docProto);

  JsonModel.find = (filter = {}) => new Query(JsonModel, 'find', filter);
  JsonModel.findOne = (filter = {}) => new Query(JsonModel, 'findOne', filter);
  JsonModel.findById = (id) => new Query(JsonModel, 'findById', { _id: id });
  JsonModel.init = async () => {};
  JsonModel.syncIndexes = async () => {};

  JsonModel.create = async (input) => {
    if (Array.isArray(input)) {
      const created = [];
      for (const item of input) {
        created.push(await JsonModel.create(item));
      }
      return created;
    }
    const validated = coerceAndValidate(schema, input, { isUpdate: false });
    checkUniqueIndexes(collectionName, schema, validated, null);
    collectionsData[collectionName].push(validated);
    scheduleFlush();
    return wrapDocument(JsonModel, validated);
  };

  JsonModel.insertMany = async (arr = []) => JsonModel.create(arr);

  JsonModel.countDocuments = async (filter = {}) => {
    const rows = collectionsData[collectionName] || [];
    return rows.filter((r) => matchesFilter(r, filter)).length;
  };

  JsonModel.distinct = async (field, filter = {}) => {
    const rows = (collectionsData[collectionName] || []).filter((r) => matchesFilter(r, filter));
    const seen = new Map();
    for (const r of rows) {
      const v = getNested(r, field);
      if (v !== undefined && v !== null) seen.set(String(normCmp(v)), v);
    }
    return Array.from(seen.values());
  };

  JsonModel.findOneAndUpdate = (filter = {}, update = {}, opts = {}) => {
    const run = async () => {
      const rows = collectionsData[collectionName];
      const idx = rows.findIndex((r) => matchesFilter(r, filter));

      if (idx === -1) {
        if (!opts.upsert) return null;
        const seed = {};
        for (const [k, v] of Object.entries(filter)) {
          if (!k.startsWith('$') && (typeof v !== 'object' || v === null || v instanceof Date || v instanceof ObjectId)) {
            setNested(seed, k, cloneDeep(v));
          }
        }
        applyUpdateOps(seed, update, { isInsert: true });
        const validated = coerceAndValidate(schema, seed, { isUpdate: false });
        checkUniqueIndexes(collectionName, schema, validated, null);
        rows.push(validated);
        scheduleFlush();
        return wrapDocument(JsonModel, validated);
      }

      const before = cloneDeep(rows[idx]);
      const updated = cloneDeep(rows[idx]);
      applyUpdateOps(updated, update, { isInsert: false });
      if (schema.options.timestamps) updated.updatedAt = new Date();
      const validated = coerceAndValidate(schema, updated, { isUpdate: false });
      checkUniqueIndexes(collectionName, schema, validated, validated._id);
      rows[idx] = validated;
      scheduleFlush();
      return wrapDocument(JsonModel, opts.new === false ? before : validated);
    };
    return {
      exec: run,
      lean: () => run().then((d) => (d ? d.toObject() : null)),
      then: (res, rej) => run().then(res, rej),
      catch: (rej) => run().catch(rej),
    };
  };

  JsonModel.findByIdAndUpdate = (id, update = {}, opts = {}) => {
    if (!ObjectId.isValid(id)) {
      const p = Promise.reject(new CastError('ObjectId', id, '_id'));
      return { then: (r, j) => p.then(r, j), catch: (j) => p.catch(j) };
    }
    return JsonModel.findOneAndUpdate({ _id: String(id).toLowerCase() }, update, opts);
  };

  JsonModel.updateOne = async (filter = {}, update = {}) => {
    const rows = collectionsData[collectionName];
    const idx = rows.findIndex((r) => matchesFilter(r, filter));
    if (idx === -1) return { matchedCount: 0, modifiedCount: 0 };
    const updated = cloneDeep(rows[idx]);
    applyUpdateOps(updated, update, { isInsert: false });
    if (schema.options.timestamps) updated.updatedAt = new Date();
    const validated = coerceAndValidate(schema, updated, { isUpdate: false });
    checkUniqueIndexes(collectionName, schema, validated, validated._id);
    rows[idx] = validated;
    scheduleFlush();
    return { matchedCount: 1, modifiedCount: 1 };
  };

  JsonModel.updateMany = async (filter = {}, update = {}) => {
    const rows = collectionsData[collectionName];
    let count = 0;
    for (let i = 0; i < rows.length; i++) {
      if (matchesFilter(rows[i], filter)) {
        const updated = cloneDeep(rows[i]);
        applyUpdateOps(updated, update, { isInsert: false });
        if (schema.options.timestamps) updated.updatedAt = new Date();
        rows[i] = coerceAndValidate(schema, updated, { isUpdate: false });
        count++;
      }
    }
    if (count > 0) scheduleFlush();
    return { matchedCount: count, modifiedCount: count };
  };

  JsonModel.deleteOne = async (filter = {}) => {
    const rows = collectionsData[collectionName];
    const idx = rows.findIndex((r) => matchesFilter(r, filter));
    if (idx === -1) return { deletedCount: 0 };
    rows.splice(idx, 1);
    scheduleFlush();
    return { deletedCount: 1 };
  };

  JsonModel.deleteMany = async (filter = {}) => {
    const rows = collectionsData[collectionName];
    const before = rows.length;
    collectionsData[collectionName] = rows.filter((r) => !matchesFilter(r, filter));
    const deletedCount = before - collectionsData[collectionName].length;
    if (deletedCount > 0) scheduleFlush();
    return { deletedCount };
  };

  JsonModel.findByIdAndDelete = async (id) => {
    if (!ObjectId.isValid(id)) throw new CastError('ObjectId', id, '_id');
    const rows = collectionsData[collectionName];
    const idx = rows.findIndex((r) => String(r._id) === String(id).toLowerCase());
    if (idx === -1) return null;
    const [removed] = rows.splice(idx, 1);
    scheduleFlush();
    return wrapDocument(JsonModel, removed);
  };

  JsonModel.findOneAndDelete = async (filter = {}) => {
    const rows = collectionsData[collectionName];
    const idx = rows.findIndex((r) => matchesFilter(r, filter));
    if (idx === -1) return null;
    const [removed] = rows.splice(idx, 1);
    scheduleFlush();
    return wrapDocument(JsonModel, removed);
  };

  JsonModel.aggregate = async (pipeline = []) => {
    let docs = (collectionsData[collectionName] || []).map(cloneDeep);
    for (const stage of pipeline) {
      if (stage.$match) {
        docs = docs.filter((d) => matchesFilter(d, stage.$match));
      } else if (stage.$group) {
        const groupSpec = stage.$group;
        const groups = new Map();
        for (const d of docs) {
          let groupKey = null;
          if (typeof groupSpec._id === 'string' && groupSpec._id.startsWith('$')) {
            groupKey = getNested(d, groupSpec._id.slice(1));
          } else {
            groupKey = groupSpec._id;
          }
          const mapKey = JSON.stringify(groupKey);
          if (!groups.has(mapKey)) {
            const init = { _id: groupKey };
            for (const k of Object.keys(groupSpec)) {
              if (k !== '_id') init[k] = 0;
            }
            groups.set(mapKey, init);
          }
          const bucket = groups.get(mapKey);
          for (const [k, expr] of Object.entries(groupSpec)) {
            if (k === '_id') continue;
            if (expr && typeof expr === 'object' && '$sum' in expr) {
              const inc =
                typeof expr.$sum === 'number'
                  ? expr.$sum
                  : typeof expr.$sum === 'string' && expr.$sum.startsWith('$')
                    ? Number(getNested(d, expr.$sum.slice(1)) || 0)
                    : 0;
              bucket[k] += inc;
            }
          }
        }
        docs = Array.from(groups.values());
      } else if (stage.$sort) {
        const entries = Object.entries(stage.$sort);
        docs.sort((a, b) => {
          for (const [k, dir] of entries) {
            const av = normCmp(getNested(a, k));
            const bv = normCmp(getNested(b, k));
            if (av === bv) continue;
            return (av < bv ? -1 : 1) * (dir >= 0 ? 1 : -1);
          }
          return 0;
        });
      } else if (stage.$limit) {
        docs = docs.slice(0, stage.$limit);
      }
    }
    return docs;
  };

  // Direct low-level collection handle (used by tamper detection test T17 & cleanup helpers)
  JsonModel.collection = {
    updateOne: async (filter, update) => {
      const rows = collectionsData[collectionName];
      const idx = rows.findIndex((r) => matchesFilter(r, filter));
      if (idx === -1) return { matchedCount: 0, modifiedCount: 0 };
      applyUpdateOps(rows[idx], update, { isInsert: false });
      scheduleFlush();
      return { matchedCount: 1, modifiedCount: 1 };
    },
    deleteMany: async (filter = {}) => JsonModel.deleteMany(filter),
    findOne: async (filter = {}) => {
      const found = (collectionsData[collectionName] || []).find((r) => matchesFilter(r, filter));
      return found ? cloneDeep(found) : null;
    },
  };

  Object.assign(JsonModel, schema.statics);
  models[name] = JsonModel;
  return JsonModel;
};

// ── Connection Interface (Zero Network / Zero MongoDB) ──────────────────────

const connection = {
  get readyState() {
    return readyState;
  },
  get host() {
    return getStoreFilePath() ? 'local-json-store' : 'in-memory-store';
  },
  get name() {
    return 'smartppe_local_store';
  },
  get collections() {
    const out = {};
    for (const collName of Object.keys(collectionsData)) {
      out[collName] = {
        deleteMany: async (filter = {}) => {
          if (!filter || Object.keys(filter).length === 0) {
            const count = (collectionsData[collName] || []).length;
            collectionsData[collName] = [];
            scheduleFlush();
            return { deletedCount: count };
          }
          const rows = collectionsData[collName] || [];
          const before = rows.length;
          collectionsData[collName] = rows.filter((r) => !matchesFilter(r, filter));
          scheduleFlush();
          return { deletedCount: before - collectionsData[collName].length };
        },
      };
    }
    return out;
  },
  async dropDatabase() {
    for (const k of Object.keys(collectionsData)) {
      collectionsData[k] = [];
    }
    scheduleFlush();
  },
  get db() {
    return {
      dropDatabase: () => connection.dropDatabase(),
      admin: () => ({ ping: async () => ({ ok: 1 }) }),
      listCollections: () => ({
        toArray: async () => Object.keys(collectionsData).map((name) => ({ name })),
      }),
    };
  },
  async close() {
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    flushToDiskSync();
    readyState = 0;
  },
};

const connect = async (customPath) => {
  if (customPath && typeof customPath === 'string' && !customPath.startsWith('mongodb')) {
    persistFilePath = customPath;
  }
  loadFromDiskSync();
  readyState = 1;
  return { connection };
};

const disconnect = async () => connection.close();

const model = (name, schema) => {
  if (models[name]) return models[name];
  return createModel(name, schema);
};

module.exports = {
  Schema,
  model,
  models,
  Types: { ObjectId },
  Error: { CastError, ValidationError },
  connection,
  connect,
  disconnect,
  flushToDiskSync,
};
