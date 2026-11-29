/**
 * Verification Test Suite for Disruption Severity Engine
 * 
 * Verifies 4 core scenarios:
 * 1. LOW (0–25)      -> Monitor
 * 2. MODERATE (26–50) -> Passenger notification
 * 3. HIGH (51–75)     -> Alternative-route recommendation
 * 4. CRITICAL (76–100)-> Alerts + alternatives + Emergency Mobility
 */

import { calculateDisruptionSeverity } from './severityEngine';

interface TestCase {
  name: string;
  expectedLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  input: Parameters<typeof calculateDisruptionSeverity>[0];
  description: string;
}

export const testCases: TestCase[] = [
  {
    name: 'Scenario 1: Minor Minor Neighborhood Delay (LOW)',
    expectedLevel: 'LOW',
    description: '20 passengers, 10 min duration, 1 route, off-peak, many alternatives, non-critical residential area',
    input: {
      title: 'Minor Route Delay',
      passengers_affected: 20,
      duration_minutes: 10,
      routes_affected: 1,
      is_peak: false,
      alternatives: 'MANY',
      location_name: 'Residential Colony Lane 4',
    },
  },
  {
    name: 'Scenario 2: Midday College Campus Halt (MODERATE)',
    expectedLevel: 'MODERATE',
    description: '120 passengers, 25 min duration, 1 route, off-peak, moderate alternatives, near College/University campus',
    input: {
      title: 'College Square Bus Halt',
      passengers_affected: 120,
      duration_minutes: 25,
      routes_affected: 1,
      is_peak: false,
      alternatives: 'MODERATE',
      location_name: 'KIIT University Campus Square',
    },
  },
  {
    name: 'Scenario 3: Peak Hour Arterial Road Block (HIGH)',
    expectedLevel: 'HIGH',
    description: '220 passengers, 45 min duration, 2 routes, peak hour, moderate alternatives, main commercial road',
    input: {
      title: 'Janpath Arterial Block',
      passengers_affected: 220,
      duration_minutes: 45,
      routes_affected: 2,
      is_peak: true,
      alternatives: 'MODERATE',
      location_name: 'Janpath Commercial Boulevard',
    },
  },
  {
    name: 'Scenario 4: Route 204 Disruption at Hub (CRITICAL)',
    expectedLevel: 'CRITICAL',
    description: '340 passengers, 60 min duration, 2 routes, peak hour, few alternatives, Railway Station hub',
    input: {
      title: 'Route 204 Disruption',
      passengers_affected: 340,
      duration_minutes: 60,
      routes_affected: 2,
      is_peak: true,
      alternatives: 'FEW',
      location_name: 'Bhubaneswar Railway Station',
    },
  },
];

export function runSeverityTests() {
  console.log('====================================================');
  console.log('🧪 RUNNING DISRUPTION SEVERITY ENGINE TEST SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  for (const tc of testCases) {
    const result = calculateDisruptionSeverity(tc.input);
    const isLevelMatch = result.level === tc.expectedLevel;

    console.log(`📌 [${tc.name}]`);
    console.log(`   Description: ${tc.description}`);
    console.log(`   Score:       ${result.score}/100`);
    console.log(`   Level:       ${result.badge} (Expected: ${tc.expectedLevel})`);
    console.log(`   Response:    ${result.responseAction}`);
    console.log(`   Reasons:`);
    result.reasons.forEach(r => console.log(`     • ${r}`));
    console.log(`   Factor Breakdown:`, {
      passengers: `${result.factors.passengersScore}/25`,
      duration: `${result.factors.durationScore}/20`,
      routes: `${result.factors.routesScore}/15`,
      peak: `${result.factors.peakScore}/15`,
      alternatives: `${result.factors.alternativesScore}/15`,
      criticalLocation: `${result.factors.criticalLocationScore}/10`,
    });

    if (isLevelMatch) {
      console.log(`   ✅ PASSED\n`);
      passed++;
    } else {
      console.log(`   ❌ FAILED (Expected ${tc.expectedLevel}, got ${result.level})\n`);
      failed++;
    }
  }

  console.log('====================================================');
  console.log(`📊 TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('====================================================');

  return { passed, failed, total: testCases.length };
}

// Auto-run if executed in Node environment
const nodeProc = typeof globalThis !== 'undefined' && 'process' in globalThis ? (globalThis as any).process : undefined;
if (nodeProc?.argv && nodeProc.argv[1]?.includes('severityEngine.test')) {
  runSeverityTests();
}
