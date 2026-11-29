import { Hospital, EmergencyCategoryType, HospitalAvailability } from "@/lib/supabase/types";

export interface MatchingCriteria {
  category: EmergencyCategoryType;
  userLatitude?: number;
  userLongitude?: number;
  radiusKm?: number;
  requireAvailability?: boolean;
}

export interface MatchedHospital extends Hospital {
  distance_km: number;
  eta_minutes: string;
  match_score: number;
  match_reasons: string[];
}

export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function estimateEtaMinutes(distanceKm: number): string {
  const avgSpeedKmh = 30;
  const baseMinutes = (distanceKm / avgSpeedKmh) * 60;
  const buffer = 3;
  const min = Math.max(5, Math.floor(baseMinutes));
  const max = Math.ceil(baseMinutes + buffer);
  return `${min} - ${max} mins`;
}

function calculateMatchScore(
  hospital: Hospital,
  criteria: MatchingCriteria,
  distanceKm: number
): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];

  if (hospital.availability) {
    const avail = hospital.availability;
    const relevantFacilities = getRelevantFacilities(criteria.category);
    let availableCount = 0;
    let totalRelevant = 0;

    for (const facility of relevantFacilities) {
      totalRelevant++;
      if (avail[facility as keyof HospitalAvailability]) {
        availableCount++;
        score += 10;
        reasons.push(`${facility} available`);
      }
    }

    if (totalRelevant > 0) {
      const availabilityRatio = availableCount / totalRelevant;
      score += availabilityRatio * 20;
    }
  }

  if (hospital.status === "accepting") {
    score += 15;
    reasons.push("Accepting patients");
  } else if (hospital.status === "limited") {
    score += 5;
    reasons.push("Limited capacity");
  } else {
    score -= 50;
    reasons.push("Currently diverting");
  }

  if (distanceKm <= 5) {
    score += 20;
    reasons.push("Very close (< 5 km)");
  } else if (distanceKm <= 10) {
    score += 10;
    reasons.push("Close (< 10 km)");
  } else if (distanceKm <= 20) {
    score += 5;
    reasons.push("Within range (< 20 km)");
  } else {
    score -= 10;
    reasons.push("Far distance");
  }

  const lastUpdate = new Date(hospital.last_updated).getTime();
  const hoursSinceUpdate = (Date.now() - lastUpdate) / (1000 * 60 * 60);
  if (hoursSinceUpdate <= 1) {
    score += 10;
    reasons.push("Availability recently updated");
  } else if (hoursSinceUpdate <= 6) {
    score += 5;
    reasons.push("Availability updated today");
  } else {
    reasons.push("Availability may be stale");
  }

  if (hospital.level === "Level 1 Apex Emergency & Trauma") {
    score += 10;
    reasons.push("Level 1 trauma center");
  }

  return { score, reasons };
}

export function getRelevantFacilities(category: EmergencyCategoryType): string[] {
  const facilityMap: Record<EmergencyCategoryType, string[]> = {
    "Chest Pain": ["cardiac_cath_lab_available", "emergency_beds_available", "icu_beds_available", "ventilators_available"],
    "Stroke Symptoms": ["stroke_ct_unit_available", "emergency_beds_available", "icu_beds_available", "ventilators_available"],
    "Serious Bleeding": ["blood_bank_available", "trauma_bay_available", "emergency_beds_available", "icu_beds_available", "ventilators_available"],
    "Severe Breathing": ["ventilators_available", "oxygen_support_available", "emergency_beds_available", "icu_beds_available"],
    "Not Sure / Other Emergency": ["emergency_beds_available", "icu_beds_available", "ventilators_available", "oxygen_support_available"],
  };
  return facilityMap[category] || facilityMap["Not Sure / Other Emergency"];
}

export function matchHospitals(
  hospitals: Hospital[],
  criteria: MatchingCriteria
): MatchedHospital[] {
  const { category, userLatitude, userLongitude, radiusKm = 20, requireAvailability = true } = criteria;

  const hasUserLocation = userLatitude != null && userLongitude != null;

  let eligible = hospitals.filter((h) => {
    if (!h.supported_categories.includes(category)) {
      return false;
    }

    if (requireAvailability && h.status === "divert") {
      return false;
    }

    if (hasUserLocation && h.latitude != null && h.longitude != null) {
      const distance = calculateDistance(userLatitude!, userLongitude!, h.latitude, h.longitude);
      if (distance > radiusKm) {
        return false;
      }
    }

    return true;
  });

  const matched: MatchedHospital[] = eligible.map((hospital) => {
    let distanceKm = 0;
    if (hasUserLocation && hospital.latitude != null && hospital.longitude != null) {
      distanceKm = calculateDistance(userLatitude!, userLongitude!, hospital.latitude, hospital.longitude);
    } else if (hospital.distance_km) {
      distanceKm = hospital.distance_km;
    }

    const { score, reasons } = calculateMatchScore(hospital, criteria, distanceKm);
    const eta = hospital.eta_minutes || estimateEtaMinutes(distanceKm);

    return {
      ...hospital,
      distance_km: distanceKm,
      eta_minutes: eta,
      match_score: score,
      match_reasons: reasons,
    };
  });

  matched.sort((a, b) => b.match_score - a.match_score);

  return matched;
}

export function findBestHospital(
  hospitals: Hospital[],
  criteria: MatchingCriteria
): MatchedHospital | null {
  const matched = matchHospitals(hospitals, criteria);
  return matched.length > 0 ? matched[0] : null;
}
