import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBackoffMs,
  getFreshnessState,
  mergeIncomingReport,
  packetToLocalReport,
  parseAndValidatePeerPacket,
  recommendSupplySources,
  sanitizeForPublicView,
  serializePeerPacket,
  validateCoordinates,
  validateReportInput,
} from './reportLogic';
import { createSeedAlerts, createSeedReports, PREDEFINED_FACILITIES } from '../data/regionBhubaneswar';

test('validateCoordinates enforces geographic bounds', () => {
  assert.equal(validateCoordinates(20.2961, 85.8245), true);
  assert.equal(validateCoordinates(95, 85.8245), false);
  assert.equal(validateCoordinates(20.2961, 190), false);
  assert.equal(validateCoordinates(Number.NaN, 85), false);
});

test('validateReportInput rejects missing required fields and invalid coordinates', () => {
  const invalid = validateReportInput({
    incident_type: 'ROAD_BLOCKED',
    title: 'ab',
    description: 'short',
    latitude: 120,
    longitude: 85.8,
    location_label: '',
    severity: 'CRITICAL',
    observed_at: 'not-a-date',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.title);
  assert.ok(invalid.errors.description);
  assert.ok(invalid.errors.coordinates);
  assert.ok(invalid.errors.observed_at);

  const valid = validateReportInput({
    incident_type: 'ROAD_BLOCKED',
    title: 'Bridge approach blocked',
    description: 'Culvert collapsed and impassable for rescue vehicles.',
    latitude: 20.2961,
    longitude: 85.8245,
    location_label: 'Jayadev Vihar Junction',
    severity: 'CRITICAL',
    observed_at: '2026-11-26T10:00:00Z',
  });
  assert.equal(valid.valid, true);
});

test('compact peer packet serializes, validates, and rejects malformed or expired TTL payloads', () => {
  const seed = createSeedReports(1_764_160_000_000)[0];
  const packet = serializePeerPacket(seed, 'AND-SENDER-1');
  const parsed = parseAndValidatePeerPacket(packet);
  assert.equal(parsed.ok, true);

  const badSchema = parseAndValidatePeerPacket({ ...packet, schema_version: 99 });
  assert.equal(badSchema.ok, false);

  const exhaustedTtl = parseAndValidatePeerPacket({ ...packet, hop_count: 4, ttl: 4 });
  assert.equal(exhaustedTtl.ok, false);

  const localCopy = packetToLocalReport(packet, 'AND-RECEIVER-2');
  assert.equal(localCopy.source_type, 'BLE_DIRECT');
  assert.equal(localCopy.sync_status, 'PENDING');
  assert.equal(localCopy.hop_count, 1);
});

test('mergeIncomingReport prevents duplicate report_id insertion and flags facility conflicts', () => {
  const now = 1_764_160_000_000;
  const seeds = createSeedReports(now);
  const dupResult = mergeIncomingReport(seeds, seeds[0]);
  assert.equal(dupResult.status, 'DUPLICATE_IGNORED');
  assert.equal(dupResult.reports.length, seeds.length);

  // Conflicting report for WH-A FOOD_PACKETS (seed says 0 EXHAUSTED)
  const conflicting = {
    ...seeds[1],
    report_id: 'RES-CONFLICT-999',
    resource: {
      ...seeds[1].resource!,
      available_quantity: 250,
      availability_status: 'LIMITED' as const,
    },
  };
  const conflictResult = mergeIncomingReport(seeds, conflicting);
  assert.equal(conflictResult.status, 'CONFLICT_FLAGGED');
  assert.equal(conflictResult.reports[0].verification_status, 'CONFLICTING');
});

test('getFreshnessState classifies fresh, aging, stale, and future clock skew', () => {
  const now = 1_764_160_000_000;
  assert.equal(getFreshnessState(new Date(now - 10 * 60_000).toISOString(), now).state, 'FRESH');
  assert.equal(getFreshnessState(new Date(now - 60 * 60_000).toISOString(), now).state, 'AGING');
  assert.equal(getFreshnessState(new Date(now - 180 * 60_000).toISOString(), now).state, 'STALE');
  assert.equal(getFreshnessState(new Date(now + 20 * 60_000).toISOString(), now).label, 'Clock skew detected');
});

test('computeBackoffMs increases exponentially with bounded jitter', () => {
  const first = computeBackoffMs(0, 0, 0.5);
  const third = computeBackoffMs(2, 0, 0.5);
  assert.equal(first, 1500);
  assert.equal(third, 6000);
});

test('recommendSupplySources ranks available depots for a shortage report', () => {
  const now = 1_764_160_000_000;
  const reports = createSeedReports(now);
  const whAShortage = reports.find((r) => r.report_id === 'RES-2048')!;
  const recs = recommendSupplySources(whAShortage, reports, PREDEFINED_FACILITIES, now);
  assert.equal(recs.length, 1);
  assert.equal(recs[0].facility.facility_id, 'WH-B');
  assert.equal(recs[0].available_quantity, 1200);
});

test('sanitizeForPublicView strips private warehouses, unverified reports, and reporter PII', () => {
  const now = 1_764_160_000_000;
  const reports = createSeedReports(now);
  const alerts = createSeedAlerts(now);
  const sanitized = sanitizeForPublicView(reports, PREDEFINED_FACILITIES, alerts, now);

  // Private warehouses WH-A and WH-B must not appear
  assert.equal(sanitized.publicFacilities.some((f) => f.category === 'WAREHOUSE'), false);
  // Unverified reports must not appear
  assert.equal(sanitized.publicIncidents.some((r) => r.report_id === 'R-2026-0089'), false);
  // Reporter identity fields must not be present
  const firstPublic = sanitized.publicIncidents[0] as Record<string, unknown>;
  assert.equal('reporter_id' in firstPublic, false);
  assert.equal('reporter_name' in firstPublic, false);
});
