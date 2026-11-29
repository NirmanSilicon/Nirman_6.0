import type {
  CorridorSnapshot,
  ForecastResponse,
  RescueEvaluationResponse,
} from '../../types/corridor';
import type { StationData } from '../timeline/StationRow';
import {
  FULL_CORRIDOR_STATIONS,
  FULL_CORRIDOR_STATIONS_UP,
  FULL_SER_STATIONS,
  FULL_SER_STATIONS_UP,
} from '../../services/corridorTimetable';
export { getDelayCauses, type DelayCause } from './delayCauseUtils';

interface TrainIdentity {
  trainNo: string;
  trainName: string;
  locationText: string;
}

export interface ArrivalPrediction {
  destinationCode: string;
  destinationName: string;
  expectedTime: string;
  likelyWindow: string;
  worstCaseTime: string;
  p10Time: string;
  p50Time: string;
  p90Time: string;
  p10DelayMins: number;
  p50DelayMins: number;
  p90DelayMins: number;
}

interface ConnectionEvaluation {
  status: 'safe' | 'at_risk' | 'uncertain';
}


/**
 * Formats 24-hour "HH:MM" or existing 12-hour strings to clean standard "hh:mm AM/PM".
 */
export function formatTime12Hour(timeStr?: string): string {
  if (!timeStr) return '12:15 PM';
  const trimmed = timeStr.trim();
  if (trimmed.toUpperCase().includes('AM') || trimmed.toUpperCase().includes('PM')) {
    return trimmed;
  }
  const [hStr, mStr] = trimmed.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr || '0', 10);
  if (isNaN(h)) return trimmed;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const mPad = m.toString().padStart(2, '0');
  const hPad = h12.toString().padStart(2, '0');
  return `${hPad}:${mPad} ${period}`;
}

/**
 * Converts a simulation UTC epoch to 12-hour IST (UTC+05:30) string.
 */
export function formatEpochTo12Hour(epoch?: number | null): string {
  if (!epoch || isNaN(epoch) || epoch <= 0) return '—';
  // IST offset is +19800 seconds
  const istSeconds = (Math.floor(epoch) + 19800) % 86400;
  const positiveSecs = istSeconds < 0 ? istSeconds + 86400 : istSeconds;
  const hours24 = Math.floor(positiveSecs / 3600);
  const minutes = Math.floor((positiveSecs % 3600) / 60);
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const mPad = minutes.toString().padStart(2, '0');
  const hPad = hours12.toString().padStart(2, '0');
  return `${hPad}:${mPad} ${period}`;
}

/**
 * Parses time strings like "12:09 PM", "12:15", "09:30 AM" into minutes from midnight.
 */
export function timeStringToMinutes(timeStr?: string): number | null {
  if (!timeStr) return null;
  const cleaned = timeStr.trim().toUpperCase();
  const match = cleaned.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridian = match[3];

  if (meridian === 'PM' && hours < 12) hours += 12;
  if (meridian === 'AM' && hours === 12) hours = 0;

  return hours * 60 + minutes;
}

/**
 * 1. Derives clean, unambiguous Train Identity with a single running status badge.
 */
export function getTrainIdentity(
  trainNo: string,
  snapshot: CorridorSnapshot
): TrainIdentity {
  const train = snapshot.trains.find((t) => t.train_no === trainNo);

  const isKolkata = snapshot.corridor_id === 'SER_HWH_KGP' || trainNo === '12822';
  const fallbackNames: Record<string, string> = isKolkata
    ? {
        '12821': 'Steel Express',
        '22895': 'Howrah–Ranchi Vande Bharat Express',
        '12822': 'Steel Express (UP)',
      }
    : {
        '12821': 'Dhauli Express',
        '22895': 'Howrah-Puri Vande Bharat Express',
        '18410': 'Sri Jagannath Express',
        '12822': 'Steel Express (UP)',
      };

  const trainName = train?.train_name || fallbackNames[trainNo] || `Express ${trainNo}`;

  if (!train) {
    return {
      trainNo,
      trainName,
      locationText: 'Location currently updating',
    };
  }

  // Location display
  let locationText = 'En route';
  if (train.status === 'AT_TERMINUS') {
    const termName =
      train.current_station === 'PURI'
        ? 'Puri Terminal'
        : train.current_station === 'BHC'
          ? 'Bhadrak'
          : train.current_station ?? 'Terminus';
    locationText = `Arrived at ${termName} (Terminus)`;
  } else if (train.current_station) {
    locationText = `Stopped at ${train.current_station} station`;
    if (train.current_station === 'CTC') locationText = 'Waiting at Cuttack (CTC)';
    if (train.current_station === 'MCA') locationText = 'Waiting at Mecheda (MCA)';
    if (train.current_station === 'SRC') locationText = 'Waiting at Santragachi (SRC)';
  } else if (train.next_station) {
    locationText = `Approaching ${train.next_station}`;
    if (train.chainage_km) {
      locationText = `Near km ${train.chainage_km.toFixed(0)} • Approaching ${train.next_station}`;
    }
  }

  return {
    trainNo,
    trainName,
    locationText,
  };
}

const DEFAULT_PREDICTIONS_BY_TRAIN: Record<string, ArrivalPrediction> = {
  '12822': {
    destinationCode: 'HWH',
    destinationName: 'Howrah Junction',
    expectedTime: '04:15 PM',
    likelyWindow: '04:15 PM – 04:25 PM',
    worstCaseTime: '04:25 PM',
    p10Time: '04:15 PM',
    p50Time: '04:18 PM',
    p90Time: '04:25 PM',
    p10DelayMins: 0,
    p50DelayMins: 3,
    p90DelayMins: 10,
  },
  '22895': {
    destinationCode: 'BBS',
    destinationName: 'Bhubaneswar',
    expectedTime: '12:05 PM',
    likelyWindow: '12:04 PM – 12:10 PM',
    worstCaseTime: '12:10 PM',
    p10Time: '12:04 PM',
    p50Time: '12:05 PM',
    p90Time: '12:10 PM',
    p10DelayMins: 4,
    p50DelayMins: 5,
    p90DelayMins: 10,
  },
  '18410': {
    destinationCode: 'BBS',
    destinationName: 'Bhubaneswar',
    expectedTime: '11:55 AM',
    likelyWindow: '11:53 AM – 12:02 PM',
    worstCaseTime: '12:02 PM',
    p10Time: '11:53 AM',
    p50Time: '11:55 AM',
    p90Time: '12:02 PM',
    p10DelayMins: 0,
    p50DelayMins: 2,
    p90DelayMins: 7,
  },
};

const KGP_DEFAULT_PREDICTION: ArrivalPrediction = {
  destinationCode: 'KGP',
  destinationName: 'Kharagpur Junction',
  expectedTime: '07:45 AM',
  likelyWindow: '07:40 AM – 08:00 AM',
  worstCaseTime: '08:00 AM',
  p10Time: '07:40 AM',
  p50Time: '07:45 AM',
  p90Time: '08:00 AM',
  p10DelayMins: 14,
  p50DelayMins: 23,
  p90DelayMins: 34,
};

const ECOR_DEFAULT_PREDICTION: ArrivalPrediction = {
  destinationCode: 'BBS',
  destinationName: 'Bhubaneswar',
  expectedTime: '12:09 PM',
  likelyWindow: '12:05 PM – 12:24 PM',
  worstCaseTime: '12:24 PM',
  p10Time: '12:05 PM',
  p50Time: '12:09 PM',
  p90Time: '12:24 PM',
  p10DelayMins: 19,
  p50DelayMins: 28,
  p90DelayMins: 37,
};

const DESTINATION_HUB_CODES = new Set(['BBS', 'PURI', 'KGP', 'HWH']);

const RESCUE_TRANSFER_COPY: Record<string, { roleBadge: string; relevanceExplanation: string }> = {
  SRC: {
    roleBadge: 'Kona Expressway Road Rescue Transfer Point',
    relevanceExplanation:
      'Recommended early-deboard station: take Kona Expressway cab here to save ~25 mins to Howrah/Kolkata.',
  },
  MCA: {
    roleBadge: 'NH-16 Road Rescue Transfer Point',
    relevanceExplanation:
      'Recommended early-deboard station: take NH-16 highway cab here to save ~32 mins to Howrah.',
  },
  CTC: {
    roleBadge: 'NH-16 Road Rescue Transfer Point',
    relevanceExplanation:
      'Recommended early-deboard station: take NH-16 highway cab here to save ~21 mins to Bhubaneswar.',
  },
  KUR: {
    roleBadge: 'NH-16 Road Rescue Transfer Point',
    relevanceExplanation:
      'Recommended early-deboard station: take NH-16 highway cab here to save ~22 mins to Bhubaneswar/Airport.',
  },
};

/**
 * 2. Derives expected arrival time, likely arrival window, and ML quantiles.
 */
export function getArrivalPrediction(
  trainNo: string,
  forecast: ForecastResponse | null,
  rescue?: RescueEvaluationResponse | null,
  destinationCode: string = 'BBS'
): ArrivalPrediction {
  const matchingForecast = forecast?.train_no === trainNo ? forecast : null;
  const targetStop =
    matchingForecast?.station_timeline?.find((s) => s.station_code === destinationCode) ??
    matchingForecast?.station_timeline?.[matchingForecast.station_timeline.length - 1];

  const p10Epoch = rescue?.train_p10_eta_epoch ?? matchingForecast?.p10_eta_epoch;
  const p50Epoch = rescue?.train_p50_eta_epoch ?? matchingForecast?.p50_eta_epoch;
  const p90Epoch = rescue?.train_p90_eta_epoch ?? matchingForecast?.p90_eta_epoch;

  // If dynamic forecast/rescue with quantiles is available, use station-matched ETAs
  if (p50Epoch && p10Epoch && p90Epoch) {
    const p10 = formatEpochTo12Hour(p10Epoch);
    const p50 = formatEpochTo12Hour(p50Epoch);
    const p90 = formatEpochTo12Hour(p90Epoch);
    return {
      destinationCode: targetStop?.station_code ?? destinationCode,
      destinationName:
        targetStop?.station_name ??
        (destinationCode === 'HWH'
          ? 'Howrah Junction'
          : destinationCode === 'KGP'
            ? 'Kharagpur Junction'
            : 'Bhubaneswar'),
      expectedTime: p50,
      likelyWindow: `${p10} – ${p90}`,
      worstCaseTime: p90,
      p10Time: p10,
      p50Time: p50,
      p90Time: p90,
      p10DelayMins: Math.round(matchingForecast?.p10_delay_mins ?? 19),
      p50DelayMins: Math.round(matchingForecast?.p50_delay_mins ?? 28),
      p90DelayMins: Math.round(matchingForecast?.p90_delay_mins ?? 37),
    };
  }

  // Train-specific fallback defaults when live forecast is loading
  if (destinationCode === 'KGP') {
    return KGP_DEFAULT_PREDICTION;
  }

  if (DEFAULT_PREDICTIONS_BY_TRAIN[trainNo]) {
    return DEFAULT_PREDICTIONS_BY_TRAIN[trainNo];
  }

  return ECOR_DEFAULT_PREDICTION;
}

/**
 * Computes connection margin in minutes (`deadline - arrival`), handling cross-midnight rollover.
 */
export function computeConnectionMarginMins(
  arrivalTimeStr: string,
  deadlineTimeStr: string
): number | null {
  const aMin = timeStringToMinutes(arrivalTimeStr);
  const dMin = timeStringToMinutes(deadlineTimeStr);
  if (aMin === null || dMin === null) return null;

  let adjustedDeadline = dMin;
  let adjustedArrival = aMin;
  if (adjustedDeadline < adjustedArrival && adjustedArrival - adjustedDeadline > 720) {
    adjustedDeadline += 1440;
  } else if (adjustedArrival < adjustedDeadline && adjustedDeadline - adjustedArrival > 720) {
    adjustedArrival += 1440;
  }
  return adjustedDeadline - adjustedArrival;
}

/**
 * 3. Enforces the logical data-consistency gate for connection status.
 */
export function evaluateLogicalConnection(
  expectedTimeStr: string,
  worstCaseTimeStr: string,
  connectionDeadlineStr: string,
  bufferMins: number = 15
): ConnectionEvaluation {
  const expectedMin = timeStringToMinutes(expectedTimeStr);
  let worstCaseMin = timeStringToMinutes(worstCaseTimeStr);
  const deadlineMin = timeStringToMinutes(connectionDeadlineStr);

  if (!connectionDeadlineStr || deadlineMin === null || expectedMin === null || worstCaseMin === null) {
    return { status: 'uncertain' };
  }

  const expectedMargin = computeConnectionMarginMins(expectedTimeStr, connectionDeadlineStr)!;
  if (worstCaseMin < expectedMin && expectedMin - worstCaseMin > 720) {
    worstCaseMin += 1440;
  }
  const adjustedExpected = deadlineMin - expectedMargin;
  const worstCaseOffset = worstCaseMin - expectedMin;
  const adjustedWorstCase = adjustedExpected + worstCaseOffset;
  const requiredPlatformArrival = deadlineMin - bufferMins;

  if (adjustedExpected > requiredPlatformArrival || adjustedWorstCase > deadlineMin) {
    return { status: 'at_risk' };
  }

  if (adjustedWorstCase > requiredPlatformArrival) {
    return { status: 'uncertain' };
  }

  return { status: 'safe' };
}

/**
 * Categorizes a station marker's passenger relevance.
 */
export function getStationRelevance(
  stationCode: string,
  selectedTrain: string,
  isRescueActive: boolean,
  isPassed: boolean,
  isCurrent: boolean
): {
  roleBadge: string;
  relevanceExplanation: string;
} {
  if (DESTINATION_HUB_CODES.has(stationCode)) {
    return {
      roleBadge: 'Destination & Connection Hub',
      relevanceExplanation:
        'Your target destination where journey concludes and onward transfers depart.',
    };
  }

  if (isRescueActive && RESCUE_TRANSFER_COPY[stationCode]) {
    return RESCUE_TRANSFER_COPY[stationCode];
  }

  if (isCurrent) {
    return {
      roleBadge: 'Current Train Location',
      relevanceExplanation: `Train ${selectedTrain} is currently stopped or holding at this platform.`,
    };
  }

  if (isPassed) {
    return {
      roleBadge: 'Station Passed',
      relevanceExplanation: 'Your train has completed this section of the corridor.',
    };
  }

  return {
    roleBadge: 'Upcoming Station',
    relevanceExplanation: 'Upcoming intermediate stop along the railway trunk corridor.',
  };
}

function resolveStopStatus(
  stationCode: string,
  chainageKm: number,
  isTerminus: boolean,
  train: CorridorSnapshot['trains'][number] | undefined,
  trainKm: number,
  hasLiveTrain: boolean,
  isUp: boolean,
  currentAssigned: boolean
): { status: 'passed' | 'current' | 'upcoming'; isHalted: boolean; assigned: boolean } {
  const isPassed = hasLiveTrain
    ? isUp
      ? chainageKm > trainKm + 0.8
      : chainageKm < trainKm - 0.8
    : false;

  if (train?.status === 'AT_TERMINUS' && isTerminus) {
    return { status: 'current', isHalted: true, assigned: true };
  }
  if (train?.current_station === stationCode) {
    return { status: 'current', isHalted: (train?.speed_kmph ?? 0) === 0, assigned: true };
  }
  if (isPassed) {
    return { status: 'passed', isHalted: false, assigned: currentAssigned };
  }
  if (!currentAssigned && (train?.next_station === stationCode || isTerminus)) {
    return {
      status: 'current',
      isHalted: (train?.speed_kmph ?? 0) === 0 && Math.abs(chainageKm - trainKm) <= 0.8,
      assigned: true,
    };
  }
  return { status: 'upcoming', isHalted: false, assigned: currentAssigned };
}

/**
 * 6. Returns complete 9-station timetable for Section 4 (Journey details).
 */
export function getStationTimeline(
  trainNo: string,
  forecast: ForecastResponse | null,
  activeSnapshot: CorridorSnapshot
): StationData[] {
  const train = activeSnapshot.trains.find((t) => t.train_no === trainNo);
  const hasLiveTrain = Boolean(train);
  const isUp = train?.direction === 'UP' || trainNo === '18410' || trainNo === '12822';
  const isKolkata = activeSnapshot.corridor_id === 'SER_HWH_KGP' || trainNo === '12822';
  const trainKm = train?.chainage_km ?? (isUp ? (isKolkata ? 115.0 : 206.0) : 0.0);

  // If live forecast provides a validated timeline for this train, map directly from it
  if (
    forecast?.train_no === trainNo &&
    forecast.station_timeline &&
    forecast.station_timeline.length > 0
  ) {
    // For Vande Bharat (22895) on ECoR, show only its actual commercial stops (BBS & PURI)
    const rawStops =
      trainNo === '22895' && !isKolkata
        ? forecast.station_timeline.filter((s) => s.is_commercial_halt)
        : forecast.station_timeline;
    const stopsToRender = rawStops.length > 0 ? rawStops : forecast.station_timeline;
    const lastIdx = stopsToRender.length - 1;
    let currentAssigned = false;
    const junctionCodes = [
      'HWH', 'SRC', 'MCA', 'PKU', 'KGP',
      'BHC', 'JKPR', 'CTC', 'BRAG', 'BBS', 'KUR', 'PURI',
    ];

    return stopsToRender.map((fcStop, idx) => {
      const isTerminus = idx === lastIdx;
      const resolved = resolveStopStatus(
        fcStop.station_code,
        fcStop.chainage_km,
        isTerminus,
        train,
        trainKm,
        hasLiveTrain,
        isUp,
        currentAssigned
      );
      currentAssigned = resolved.assigned;

      const schedArr = formatEpochTo12Hour(fcStop.sched_arr_epoch);
      const schedDep = isTerminus ? '—' : formatEpochTo12Hour(fcStop.sched_dep_epoch);
      const projArr = formatEpochTo12Hour(fcStop.projected_arr_epoch);
      const projDep = isTerminus ? '—' : formatEpochTo12Hour(fcStop.projected_dep_epoch);

      return {
        station_code: fcStop.station_code,
        station_name: fcStop.station_name,
        chainage_km: fcStop.chainage_km,
        scheduled_arr: schedArr,
        scheduled_dep: schedDep,
        projected_arr: projArr,
        projected_dep: projDep,
        delay_mins: Math.max(0, Math.round(fcStop.net_delay_mins)),
        platform: isTerminus ? 'PF (Terminus)' : idx === 0 ? 'PF (Origin)' : 'PF (Main)',
        is_junction: junctionCodes.includes(fcStop.station_code),
        status: resolved.status,
        is_terminus: isTerminus,
        is_halted: resolved.isHalted,
      };
    });
  }

  // Fallback to static base stations when forecast is still loading
  const baseStations = isKolkata
    ? (isUp ? FULL_SER_STATIONS_UP : FULL_SER_STATIONS)
    : (isUp ? FULL_CORRIDOR_STATIONS_UP : FULL_CORRIDOR_STATIONS);

  const lastIdx = baseStations.length - 1;
  let currentAssigned = false;
  return baseStations.map((stn, idx) => {
    const isTerminus = idx === lastIdx;
    const resolved = resolveStopStatus(
      stn.station_code,
      stn.chainage_km,
      isTerminus,
      train,
      trainKm,
      hasLiveTrain,
      isUp,
      currentAssigned
    );
    currentAssigned = resolved.assigned;

    return {
      ...stn,
      status: resolved.status,
      is_terminus: isTerminus,
      is_halted: resolved.isHalted,
    };
  });
}
