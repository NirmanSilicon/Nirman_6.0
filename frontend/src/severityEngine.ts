/**
 * Disruption Severity Engine for TransitTwin
 * 
 * Lightweight, zero-dependency module to calculate disruption severity (0–100),
 * classify operational levels (LOW, MODERATE, HIGH, CRITICAL), and generate
 * actionable response recommendations with transparent causal reasons.
 * 
 * Factor Weights:
 * - Passengers affected: 25%
 * - Duration: 20%
 * - Routes affected: 15%
 * - Peak / Off-peak: 15%
 * - Alternative availability: 15%
 * - Critical locations: 10%
 */

export type SeverityLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
export type AlternativeAvailability = 'NONE' | 'FEW' | 'MODERATE' | 'MANY';

export interface DisruptionInput {
  id?: string | number;
  title?: string;
  name?: string;
  type?: string;
  disruption_type?: string;
  description?: string;

  // Factor 1: Passengers affected (25%)
  passengers_affected?: number;
  passengers?: number;
  passenger_count?: number;
  waiting_passengers?: number;

  // Factor 2: Duration in minutes (20%)
  duration_minutes?: number;
  duration?: number;
  durationMinutes?: number;

  // Factor 3: Routes affected (15%)
  routes_affected?: number | string[] | Array<{ id?: any; name?: string }>;
  routes?: number | string[] | Array<{ id?: any; name?: string }>;
  affected_routes_count?: number;

  // Factor 4: Peak / Off-peak (15%)
  is_peak?: boolean;
  peak_hour?: boolean;
  time_of_day?: 'PEAK' | 'OFF_PEAK' | string;
  timestamp?: string | Date;

  // Factor 5: Alternative availability (15%)
  alternative_availability?: AlternativeAvailability | number | string;
  alternatives?: AlternativeAvailability | number | string;
  alternative_routes_count?: number;

  // Factor 6: Critical locations (10%)
  location_name?: string;
  location_type?: string;
  critical_location?: boolean;
  affected_stop_name?: string;
  entity_name?: string;
  target_name?: string;
  stops_affected?: Array<string | { name?: string }>;

  // Optional blast radius payload from simulation
  blast_radius?: any;
}

export interface SeverityFactors {
  passengersScore: number;       // max 25
  passengersRaw: number;
  durationScore: number;         // max 20
  durationMinutesRaw: number;
  routesScore: number;           // max 15
  routesCountRaw: number;
  peakScore: number;             // max 15
  isPeakRaw: boolean;
  alternativesScore: number;     // max 15
  alternativesRaw: AlternativeAvailability;
  criticalLocationScore: number; // max 10
  criticalLocationDetected: boolean;
  criticalLocationName?: string;
}

export interface SeverityResult {
  score: number;                 // 0–100
  level: SeverityLevel;
  badge: string;                 // e.g. "🔴 CRITICAL"
  color: string;                 // Hex or Tailwind color
  textColor: string;
  bgColor: string;
  borderColor: string;
  factors: SeverityFactors;
  reasons: string[];
  responseAction: string;
  responseActionsHierarchy: Array<{
    level: SeverityLevel;
    action: string;
    isActive: boolean;
  }>;
}

// Critical location keywords for Bhubaneswar & transit infrastructure
const CRITICAL_KEYWORDS = [
  // Medical
  { keyword: 'hospital', label: 'Hospital' },
  { keyword: 'aiims', label: 'AIIMS Hospital' },
  { keyword: 'sum', label: 'SUM Hospital' },
  { keyword: 'capital hospital', label: 'Capital Hospital' },
  { keyword: 'apollo', label: 'Apollo Hospital' },
  { keyword: 'sishu bhawan', label: 'Pediatric Hospital' },
  { keyword: 'medical', label: 'Medical Facility' },
  { keyword: 'clinic', label: 'Healthcare Clinic' },
  { keyword: 'trauma', label: 'Trauma Center' },
  // Rail & Airport Hubs
  { keyword: 'railway station', label: 'Railway station' },
  { keyword: 'train station', label: 'Railway station' },
  { keyword: 'master canteen', label: 'Master Canteen Railway Hub' },
  { keyword: 'station square', label: 'Station Square' },
  { keyword: 'airport', label: 'Biju Patnaik Airport' },
  { keyword: 'aerodrome', label: 'Airport Hub' },
  // Major Terminals
  { keyword: 'baramunda', label: 'Baramunda ISBT Terminal' },
  { keyword: 'isbt', label: 'Inter-State Bus Terminal' },
  { keyword: 'terminal', label: 'Transit Terminal' },
  { keyword: 'bus stand', label: 'Central Bus Stand' },
  // Schools / Colleges / Universities
  { keyword: 'university', label: 'University' },
  { keyword: 'college', label: 'College' },
  { keyword: 'school', label: 'School' },
  { keyword: 'kiit', label: 'KIIT University Campus' },
  { keyword: 'vani vihar', label: 'Utkal University (Vani Vihar)' },
  { keyword: 'iter', label: 'ITER College Campus' },
  { keyword: 'infocity', label: 'Infocity IT & Education Corridor' },
  { keyword: 'campus', label: 'Academic Campus' },
  // Emergency facilities
  { keyword: 'emergency', label: 'Emergency Facility' },
  { keyword: 'fire station', label: 'Fire & Rescue Facility' },
  { keyword: 'police', label: 'Police Headquarters' },
];

/**
 * Check if the time corresponds to standard peak traffic hours (08:00-11:00 or 17:00-20:30)
 */
function isCurrentTimePeak(dateInput?: string | Date): boolean {
  try {
    const d = dateInput ? new Date(dateInput) : new Date();
    if (isNaN(d.getTime())) return false;
    const hours = d.getHours() + d.getMinutes() / 60;
    // Morning peak 8:00 - 11:00, Evening peak 17:00 - 20:30
    return (hours >= 8.0 && hours <= 11.0) || (hours >= 17.0 && hours <= 20.5);
  } catch {
    return false;
  }
}

/**
 * Check if location name contains critical keywords
 */
function detectCriticalLocation(text: string): { isCritical: boolean; label?: string } {
  if (!text) return { isCritical: false };
  const lower = text.toLowerCase();
  for (const item of CRITICAL_KEYWORDS) {
    if (lower.includes(item.keyword)) {
      return { isCritical: true, label: item.label };
    }
  }
  return { isCritical: false };
}

/**
 * Main Disruption Severity Calculation Function
 * 
 * @param disruption Disruption object containing impact attributes
 * @returns Comprehensive severity score (0–100), level, factor breakdown, and reasons
 */
export function calculateDisruptionSeverity(disruption: DisruptionInput = {}): SeverityResult {
  // -------------------------------------------------------------
  // 1. EXTRACT / NORMALIZE INPUTS
  // -------------------------------------------------------------

  // Factor 1: Passengers affected
  let passengers = disruption.passengers_affected ?? 
                   disruption.passengers ?? 
                   disruption.passenger_count ?? 
                   disruption.waiting_passengers ?? 0;

  // Fallback from blast_radius metrics if provided
  if (!passengers && disruption.blast_radius) {
    const br = disruption.blast_radius;
    const waitingSecs = (br.disrupted_metrics?.total_waiting_seconds || 0) - (br.baseline_metrics?.total_waiting_seconds || 0);
    const queueDiff = (br.disrupted_metrics?.max_queue_size || 0) - (br.baseline_metrics?.max_queue_size || 0);
    passengers = Math.max(0, queueDiff * 8 + Math.round(waitingSecs / 120));
  }

  // Factor 2: Duration in minutes
  let duration = disruption.duration_minutes ?? 
                 disruption.duration ?? 
                 disruption.durationMinutes ?? 20;

  // Factor 3: Routes affected
  let routesCount = 1;
  if (typeof disruption.routes_affected === 'number') {
    routesCount = disruption.routes_affected;
  } else if (Array.isArray(disruption.routes_affected)) {
    routesCount = disruption.routes_affected.length;
  } else if (typeof disruption.routes === 'number') {
    routesCount = disruption.routes;
  } else if (Array.isArray(disruption.routes)) {
    routesCount = disruption.routes.length;
  } else if (disruption.affected_routes_count) {
    routesCount = disruption.affected_routes_count;
  } else if (disruption.blast_radius?.affected_vehicles) {
    routesCount = Math.max(1, Math.min(4, Math.ceil(disruption.blast_radius.affected_vehicles.length / 2)));
  }

  // Factor 4: Peak / Off-peak
  let isPeak = false;
  if (typeof disruption.is_peak === 'boolean') {
    isPeak = disruption.is_peak;
  } else if (typeof disruption.peak_hour === 'boolean') {
    isPeak = disruption.peak_hour;
  } else if (disruption.time_of_day) {
    isPeak = disruption.time_of_day.toUpperCase() === 'PEAK';
  } else if (disruption.timestamp) {
    isPeak = isCurrentTimePeak(disruption.timestamp);
  }

  // Factor 5: Alternative availability ('NONE' | 'FEW' | 'MODERATE' | 'MANY')
  let rawAlt = disruption.alternative_availability ?? disruption.alternatives;
  let alternatives: AlternativeAvailability = 'FEW';

  if (typeof rawAlt === 'string') {
    const upper = rawAlt.toUpperCase();
    if (upper === 'NONE' || upper === '0' || upper.includes('NO')) alternatives = 'NONE';
    else if (upper === 'FEW' || upper === '1' || upper.includes('LOW')) alternatives = 'FEW';
    else if (upper === 'MODERATE' || upper === 'MEDIUM' || upper === '2') alternatives = 'MODERATE';
    else if (upper === 'MANY' || upper === 'HIGH' || upper.includes('ABUNDANT') || upper.includes('3')) alternatives = 'MANY';
  } else if (typeof rawAlt === 'number') {
    if (rawAlt <= 0) alternatives = 'NONE';
    else if (rawAlt === 1) alternatives = 'FEW';
    else if (rawAlt === 2) alternatives = 'MODERATE';
    else alternatives = 'MANY';
  } else if (typeof disruption.alternative_routes_count === 'number') {
    if (disruption.alternative_routes_count <= 0) alternatives = 'NONE';
    else if (disruption.alternative_routes_count === 1) alternatives = 'FEW';
    else if (disruption.alternative_routes_count === 2) alternatives = 'MODERATE';
    else alternatives = 'MANY';
  }

  // Factor 6: Critical location
  let isCriticalLocation = Boolean(disruption.critical_location);
  let criticalLabel: string | undefined;

  const locationText = [
    disruption.location_name,
    disruption.location_type,
    disruption.affected_stop_name,
    disruption.entity_name,
    disruption.target_name,
    disruption.title,
    disruption.description,
    Array.isArray(disruption.stops_affected) ? disruption.stops_affected.map(s => typeof s === 'string' ? s : s.name).join(' ') : ''
  ].filter(Boolean).join(' ');

  if (!isCriticalLocation && locationText) {
    const check = detectCriticalLocation(locationText);
    isCriticalLocation = check.isCritical;
    criticalLabel = check.label;
  } else if (isCriticalLocation && !criticalLabel) {
    criticalLabel = disruption.location_name || 'Critical facility';
  }

  // -------------------------------------------------------------
  // 2. CALCULATE COMPONENT SCORES
  // -------------------------------------------------------------

  // 1. Passengers (25% max)
  // Scaling: 0 pax = 0pts; ~100 pax = 8pts; ~250 pax = 16pts; 400+ pax = 25pts
  const passengersScore = Math.min(25, Math.round((Math.min(passengers, 400) / 400) * 25));

  // 2. Duration (20% max)
  // Scaling: 0-10m = 3pts; ~30m = 8pts; ~60m = 14pts; 120m+ = 20pts
  const durationScore = Math.min(20, Math.round((Math.min(duration, 120) / 120) * 20));

  // 3. Routes Affected (15% max)
  // 0 routes = 0pts; 1 route = 6pts; 2 routes = 11pts; 3+ routes = 15pts
  const routesScore = routesCount >= 3 ? 15 : routesCount === 2 ? 11 : routesCount === 1 ? 6 : 0;

  // 4. Peak / Off-peak (15% max)
  // Peak = 15pts; Off-peak = 3pts
  const peakScore = isPeak ? 15 : 3;

  // 5. Alternative Availability (15% max)
  // Fewer alternatives = higher disruption risk
  // NONE = 15pts; FEW = 10pts; MODERATE = 5pts; MANY = 0pts
  const alternativesScore = alternatives === 'NONE' ? 15 :
                            alternatives === 'FEW' ? 10 :
                            alternatives === 'MODERATE' ? 5 : 0;

  // 6. Critical Locations (10% max)
  const criticalLocationScore = isCriticalLocation ? 10 : 0;

  // Total Score (0–100)
  const rawScore = passengersScore + durationScore + routesScore + peakScore + alternativesScore + criticalLocationScore;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  // -------------------------------------------------------------
  // 3. CLASSIFICATION & RECOMMENDATION
  // -------------------------------------------------------------
  let level: SeverityLevel = 'LOW';
  let badge = '🟢 LOW';
  let color = '#22c55e'; // green-500
  let textColor = 'text-emerald-400';
  let bgColor = 'bg-emerald-950/40';
  let borderColor = 'border-emerald-600/50';
  let responseAction = 'Monitor';

  if (score >= 76) {
    level = 'CRITICAL';
    badge = '🔴 CRITICAL';
    color = '#ef4444'; // red-500
    textColor = 'text-rose-400';
    bgColor = 'bg-rose-950/40';
    borderColor = 'border-rose-600/50';
    responseAction = 'Alerts + alternatives + Emergency Mobility';
  } else if (score >= 51) {
    level = 'HIGH';
    badge = '🟠 HIGH';
    color = '#f97316'; // orange-500
    textColor = 'text-orange-400';
    bgColor = 'bg-orange-950/40';
    borderColor = 'border-orange-600/50';
    responseAction = 'Alternative-route recommendation';
  } else if (score >= 26) {
    level = 'MODERATE';
    badge = '🟡 MODERATE';
    color = '#eab308'; // yellow-500
    textColor = 'text-amber-400';
    bgColor = 'bg-amber-950/40';
    borderColor = 'border-amber-600/50';
    responseAction = 'Passenger notification';
  } else {
    level = 'LOW';
    badge = '🟢 LOW';
    color = '#22c55e';
    textColor = 'text-emerald-400';
    bgColor = 'bg-emerald-950/40';
    borderColor = 'border-emerald-600/50';
    responseAction = 'Monitor';
  }

  // -------------------------------------------------------------
  // 4. TRANSPARENT "WHY?" REASONS
  // -------------------------------------------------------------
  const reasons: string[] = [];

  // Reason 1: Passengers
  if (passengers > 0) {
    reasons.push(`${passengers.toLocaleString()} passengers affected`);
  } else {
    reasons.push('Low passenger density zone');
  }

  // Reason 2: Peak status
  if (isPeak) {
    reasons.push('Peak hour');
  } else {
    reasons.push('Off-peak period');
  }

  // Reason 3: Routes affected
  if (routesCount > 1) {
    reasons.push(`${routesCount} routes affected`);
  } else {
    reasons.push('1 route affected');
  }

  // Reason 4: Critical location
  if (isCriticalLocation) {
    reasons.push(`${criticalLabel || 'Critical facility'} affected`);
  }

  // Reason 5: Alternative availability
  if (alternatives === 'NONE') {
    reasons.push('No alternative routes available');
  } else if (alternatives === 'FEW') {
    reasons.push('Few alternatives');
  } else if (alternatives === 'MODERATE') {
    reasons.push('Moderate alternatives available');
  } else {
    reasons.push('Abundant alternative routes');
  }

  // Reason 6: Extended duration mention if significant
  if (duration >= 45) {
    reasons.push(`Extended delay (${duration} min duration)`);
  }

  // Hierarchy table for UI presentation
  const responseActionsHierarchy: Array<{ level: SeverityLevel; action: string; isActive: boolean }> = [
    { level: 'LOW', action: 'Monitor', isActive: level === 'LOW' },
    { level: 'MODERATE', action: 'Passenger notification', isActive: level === 'MODERATE' },
    { level: 'HIGH', action: 'Alternative-route recommendation', isActive: level === 'HIGH' },
    { level: 'CRITICAL', action: 'Alerts + alternatives + Emergency Mobility', isActive: level === 'CRITICAL' },
  ];

  return {
    score,
    level,
    badge,
    color,
    textColor,
    bgColor,
    borderColor,
    factors: {
      passengersScore,
      passengersRaw: passengers,
      durationScore,
      durationMinutesRaw: duration,
      routesScore,
      routesCountRaw: routesCount,
      peakScore,
      isPeakRaw: isPeak,
      alternativesScore,
      alternativesRaw: alternatives,
      criticalLocationScore,
      criticalLocationDetected: isCriticalLocation,
      criticalLocationName: criticalLabel,
    },
    reasons,
    responseAction,
    responseActionsHierarchy,
  };
}
