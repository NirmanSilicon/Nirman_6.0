"""The business twin: an in-memory dependency graph built from the database
(OPS-1, OPS-4). Supplier -> material -> product -> production plan -> order."""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from .impact import Delivery, MaterialSituation, OrderNeed


@dataclass
class Twin:
    materials: dict[str, m.Material] = field(default_factory=dict)
    suppliers: dict[str, m.Supplier] = field(default_factory=dict)
    products: dict[str, m.Product] = field(default_factory=dict)
    bom: dict[str, list[tuple[str, float]]] = field(default_factory=dict)  # product -> [(material, qty)]
    stock: dict[str, float] = field(default_factory=dict)
    stock_rows: list[m.StockItem] = field(default_factory=list)
    deliveries: list[tuple[m.IncomingDelivery, str, str]] = field(default_factory=list)  # (row, supplier, material)
    orders: dict[str, m.CustomerOrder] = field(default_factory=dict)
    order_product: dict[str, str] = field(default_factory=dict)
    plans: list[tuple[m.ProductionPlan, str, str | None]] = field(default_factory=list)  # (row, product, order ref)
    quotes: list[tuple[m.Quote, str, str]] = field(default_factory=list)  # (row, supplier, material)
    sites: dict[int, m.Site] = field(default_factory=dict)
    imports: dict[int, m.ImportRecord] = field(default_factory=dict)

    @property
    def empty(self) -> bool:
        return not self.materials

    def material_products(self, mcode: str) -> list[tuple[str, float]]:
        return [(p, q) for p, lines in self.bom.items() for (mc, q) in lines if mc == mcode]

    def supplier_materials(self, scode: str) -> set[str]:
        out = {mc for (_, s, mc) in self.quotes if s == scode}
        out |= {mc for (_, s, mc) in self.deliveries if s == scode}
        sup = self.suppliers.get(scode)
        if sup:
            out |= {c for c in (sup.material_codes or []) if c in self.materials}
        return out

    def primary_price(self, mcode: str) -> float | None:
        qs = [q for (q, _, mc) in self.quotes if mc == mcode]
        if not qs:
            return None
        prim = [q for q in qs if q.is_primary]
        return (prim[0] if prim else min(qs, key=lambda q: q.price)).price

    def primary_supplier(self, mcode: str) -> str | None:
        for (q, s, mc) in self.quotes:
            if mc == mcode and q.is_primary:
                return s
        return None


def load(db: Session) -> Twin:
    t = Twin()
    t.imports = {r.id: r for r in db.scalars(select(m.ImportRecord))}
    t.sites = {s.id: s for s in db.scalars(select(m.Site))}
    t.materials = {x.code: x for x in db.scalars(select(m.Material))}
    mat_by_id = {x.id: x.code for x in t.materials.values()}
    t.suppliers = {x.code: x for x in db.scalars(select(m.Supplier))}
    sup_by_id = {x.id: x.code for x in t.suppliers.values()}
    t.products = {x.code: x for x in db.scalars(select(m.Product))}
    prod_by_id = {x.id: x.code for x in t.products.values()}
    for b in db.scalars(select(m.BomLine)):
        t.bom.setdefault(prod_by_id[b.product_id], []).append((mat_by_id[b.material_id], b.qty_per_unit))
    t.stock_rows = list(db.scalars(select(m.StockItem)))
    for s in t.stock_rows:
        code = mat_by_id[s.material_id]
        t.stock[code] = t.stock.get(code, 0.0) + s.quantity
    for d in db.scalars(select(m.IncomingDelivery)):
        t.deliveries.append((d, sup_by_id.get(d.supplier_id), mat_by_id.get(d.material_id)))
    orders = list(db.scalars(select(m.CustomerOrder)))
    order_by_id = {o.id: o.ref for o in orders}
    for o in orders:
        t.orders[o.ref] = o
        t.order_product[o.ref] = prod_by_id.get(o.product_id)
    for p in db.scalars(select(m.ProductionPlan)):
        t.plans.append((p, prod_by_id.get(p.product_id), order_by_id.get(p.order_id)))
    for q in db.scalars(select(m.Quote)):
        t.quotes.append((q, sup_by_id.get(q.supplier_id), mat_by_id.get(q.material_id)))
    return t


def open_orders_for_material(t: Twin, mcode: str, today: date) -> list[OrderNeed]:
    uses = dict(t.material_products(mcode))
    out = []
    for ref, o in t.orders.items():
        pcode = t.order_product.get(ref)
        if pcode in uses and o.status == "open" and o.due_date >= today:
            prod = t.products[pcode]
            out.append(OrderNeed(ref=ref, customer=o.customer, product_code=pcode, product_name=prod.name,
                                 units=o.quantity, bom_qty=uses[pcode], due_date=o.due_date, value=o.value))
    return out


def plan_need(t: Twin, mcode: str, today: date, until: date | None) -> float:
    """Material required by open production plans from today until `until`."""
    if until is None:
        return 0.0
    uses = dict(t.material_products(mcode))
    total = 0.0
    for p, pcode, _ in t.plans:
        if pcode in uses and p.end_date >= today and p.start_date <= until:
            total += p.quantity * uses[pcode]
    return total


def situation(t: Twin, mcode: str, today: date, *, delays: dict[str, tuple[float, str]] | None = None,
              excluded: dict[str, str] | None = None, price_rise: tuple[float, date] | None = None) -> MaterialSituation:
    delays = delays or {}
    excluded = excluded or {}
    mat = t.materials[mcode]
    orders = open_orders_for_material(t, mcode, today)
    last_due = max((o.due_date for o in orders), default=None)
    deliveries = []
    for d, scode, mc in t.deliveries:
        if mc != mcode or d.status not in ("confirmed", "open", "dispatched") or d.expected_date < today:
            continue
        days, ev = delays.get(d.ref, (0.0, None))
        deliveries.append(Delivery(ref=d.ref, supplier_code=scode, supplier_name=t.suppliers[scode].name,
                                   quantity=d.quantity, expected_date=d.expected_date, delay_days=days,
                                   delay_event_id=ev, excluded_reason=excluded.get(d.ref)))
    current = t.primary_price(mcode)
    later, eff = (None, None)
    if price_rise and current is not None:
        later, eff = current + price_rise[0], price_rise[1]
    return MaterialSituation(code=mcode, name=mat.name, unit=mat.unit, on_hand=t.stock.get(mcode, 0.0),
                             plan_need=plan_need(t, mcode, today, last_due), deliveries=deliveries,
                             orders=orders, current_price=current, later_price=later, price_effective=eff)


def dependents(t: Twin, kind: str, code: str, today: date) -> dict:
    """Given a supplier, material or site, return what depends on it (OPS-4)."""
    if kind == "supplier":
        mats = t.supplier_materials(code)
    elif kind == "material":
        mats = {code}
    elif kind == "site":
        mats = {mc for s in t.stock_rows for mc in [next((k for k, v in t.materials.items() if v.id == s.material_id), None)]
                if t.sites.get(s.site_id) and t.sites[s.site_id].code == code and mc}
    elif kind == "product":
        mats = set()
    else:
        mats = set()
    prods = {p for mc in mats for p, _ in t.material_products(mc)} if kind != "product" else {code}
    plans = [p.ref for p, pc, _ in t.plans if pc in prods and p.end_date >= today]
    orders = [ref for ref, o in t.orders.items() if t.order_product.get(ref) in prods and o.status == "open"]
    return {"materials": sorted(mats), "products": sorted(prods), "plans": sorted(plans), "orders": sorted(orders)}


def provenance(t: Twin, import_id: int | None) -> dict:
    rec = t.imports.get(import_id) if import_id else None
    if not rec:
        return {"source": "unknown", "confirmation": "unknown"}
    return {
        "source": "file", "filename": rec.filename, "import_id": rec.id,
        "imported_at": rec.committed_at.isoformat() if rec.committed_at else None,
        "confirmation": "confirmed" if rec.status == "committed" else "pending",
        "mapping_version": rec.mapping_version,
    }
