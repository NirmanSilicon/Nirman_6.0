import type {
  CorridorSnapshot,
  ForecastResponse,
} from '../../types/corridor';
import { getTrackSliceForBlock } from '../../services/corridorData';

export interface DelayCause {
  id: string;
  title: string;
  tag: string;
  tagType: 'confirmed' | 'projected' | 'clear';
  explanation: string;
  locationName?: string;
  coordinates?: [number, number];
  popupTitle?: string;
  popupMessage?: string;
  highlightType?: 'freight_zone' | 'cuttack_loop' | 'station' | null;
}

const STATION_COORDINATES_MAP: Record<string, [number, number]> = {
  BHC: [86.4950, 21.0583],
  JJKR: [86.1333, 20.9500],
  JKPR: [86.0600, 20.9400],
  NRG: [85.9200, 20.5500],
  CTC: [85.8829, 20.4625],
  BRAG: [85.8300, 20.4000],
  BBS: [85.8333, 20.2667],
  KUR: [85.7333, 20.1833],
  PURI: [85.8314, 19.8133],
  HWH: [88.3426, 22.5830],
  SRC: [88.2830, 22.5800],
  ULB: [88.1100, 22.4700],
  BZN: [87.9700, 22.4600],
  MCA: [87.8600, 22.4200],
  PKU: [87.7200, 22.4100],
  BCK: [87.5500, 22.3700],
  KGP: [87.3200, 22.3300],
};

const SER_STATION_CODES = new Set(['HWH', 'SRC', 'ULB', 'BZN', 'MCA', 'PKU', 'BCK', 'KGP']);

function isSerCorridorContext(
  trainNo: string,
  forecast: ForecastResponse | null,
  trainObj: CorridorSnapshot['trains'][number] | undefined,
  snapshot?: CorridorSnapshot | null
): boolean {
  if (trainNo === '12822' || snapshot?.corridor_id === 'SER_HWH_KGP') return true;
  if (trainObj?.lon != null && trainObj.lon > 87.0) return true;
  return Boolean(forecast?.station_timeline?.some((s) => SER_STATION_CODES.has(s.station_code)));
}

/**
 * Generates up to 2-3 delay causes in everyday passenger wording.
 */
export function getDelayCauses(
  trainNo: string,
  forecast: ForecastResponse | null,
  currentStation?: string | null,
  currentTrainDelayMins?: number,
  snapshot?: CorridorSnapshot | null
): DelayCause[] {
  const trainObj = snapshot?.trains?.find((t) => t.train_no === trainNo);
  const matchingShadow = snapshot?.phantom_freights?.find(
    (f) => f.direction === (forecast?.direction ?? trainObj?.direction)
  );
  const activeCards = (forecast?.causal_cards ?? []).filter((c) => c.added_delay_mins > 0);
  if (activeCards.length > 0) {
    const titleMap: Record<string, string> = {
      FREIGHT_SHADOW_DRAG: 'Goods Train Detected Ahead',
      PRIORITY_OVERTAKE_HOLD: 'Loop-Line Overtake Hold',
      CASCADE_DOUBLE_OVERTAKE: 'Extended Double Overtake Hold',
      MONSOON_WEATHER_DRAG: 'Heavy Monsoon Weather Drag',
      STATIC_TSR_CAUTION: 'Track Maintenance Caution (30 km/h TSR)',
      COACHING_CONGESTION: 'Preceding Train Signal Congestion',
      JUNCTION_THROAT_HOLD: 'Junction Platform / Throat Hold',
      OHE_OR_BRAKE_FAULT: 'OHE Trip / Brake-Binding Clearance',
    };
    return activeCards.map((c, idx) => {
      const isFreight = c.event.includes('FREIGHT');
      const accPct =
        isFreight && matchingShadow
          ? Math.round((matchingShadow.freight_probability ?? 0) * 100)
          : null;
      const blockGeom =
        isFreight && matchingShadow
          ? getTrackSliceForBlock(matchingShadow.block_id)
          : null;
      return {
        id: `live-cause-${idx}-${c.event}`,
        title: titleMap[c.event] || c.event.replace(/_/g, ' '),
        tag: `+${Math.round(c.added_delay_mins)}m delay${accPct ? ` • ${accPct}% AI Acc` : ''}`,
        tagType: c.event.includes('OVERTAKE') ? 'projected' : 'confirmed',
        explanation: c.human_message,
        locationName: blockGeom
          ? `${blockGeom.fromName} – ${blockGeom.toName}`
          : `${c.station_name} (${c.station_code})`,
        coordinates:
          blockGeom?.midpoint || STATION_COORDINATES_MAP[c.station_code] || [85.856, 20.431],
        popupTitle: titleMap[c.event] || c.event,
        popupMessage: c.human_message,
        highlightType: isFreight
          ? 'freight_zone'
          : c.event.includes('OVERTAKE')
            ? 'cuttack_loop'
            : 'station',
      };
    });
  }

  if (trainObj?.status === 'UNSCHEDULED_SLOWDOWN') {
    return [
      {
        id: `cause-analyzing-${trainNo}`,
        title: 'Unscheduled Slowdown Detected',
        tag: 'AI Analyzing...',
        tagType: 'projected',
        explanation:
          'Train slowed down behind an unseen obstruction ahead. Running STR + Bayesian freight accuracy model before updating delay.',
        locationName: `Near km ${(trainObj.chainage_km ?? 115).toFixed(1)}`,
        coordinates: [trainObj.lon ?? 85.856, trainObj.lat ?? 20.431],
        popupTitle: 'Analyzing Slowdown',
        popupMessage: 'AI model evaluating Section Traversal Ratio (STR) to verify goods train ahead.',
        highlightType: 'station',
      },
    ];
  }

  const forecastDelayMins = Math.round(
    Math.max(
      forecast?.p50_delay_mins ?? 0,
      forecast?.p90_delay_mins ?? 0,
      currentTrainDelayMins ?? 0
    )
  );
  const isSER = isSerCorridorContext(trainNo, forecast, trainObj, snapshot);

  if (forecast && forecastDelayMins > 0) {
    const isUp = forecast.direction === 'UP' || trainNo === '18410' || trainNo === '12822';
    const routeText = isSER
      ? isUp
        ? 'Kharagpur – Howrah UP Line'
        : 'Howrah – Kharagpur DN Line'
      : isUp
        ? 'Puri – Bhadrak UP Line'
        : 'Bhadrak – Puri DN Line';
    const stationCode = currentStation || (isSER ? (isUp ? 'SRC' : 'MCA') : isUp ? 'BBS' : 'CTC');
    return [
      {
        id: `cause-traffic-${trainNo}`,
        title: 'Corridor Signal & Traffic Drag',
        tag: `+${forecastDelayMins}m delay`,
        tagType: 'projected',
        explanation: `Projected traffic drag and minor signal spacing ahead may add up to ${forecastDelayMins} mins by destination.`,
        locationName: currentStation ? `Near ${currentStation} • ${routeText}` : routeText,
        coordinates:
          STATION_COORDINATES_MAP[stationCode] || (isSER ? [87.97, 22.46] : [85.856, 20.431]),
        popupTitle: 'Corridor Signal & Traffic Drag',
        popupMessage: `Projected traffic drag and minor signal spacing ahead may add up to ${forecastDelayMins} mins by destination.`,
        highlightType: 'station',
      },
    ];
  }

  if (forecast) {
    return [
      {
        id: `cause-clear-${trainNo}`,
        title: 'Clear route ahead',
        tag: 'Clear route',
        tagType: 'clear',
        explanation: 'No delays reported ahead—track is clear.',
        locationName: isSER
          ? forecast.direction === 'UP'
            ? 'Kharagpur – Howrah UP Line'
            : 'Howrah – Kharagpur DN Line'
          : forecast.direction === 'UP'
            ? 'Bhubaneswar – Bhadrak UP Line'
            : 'Bhadrak – Puri DN Line',
        coordinates: isSER ? [88.196, 22.525] : [85.92, 20.55],
        popupTitle: 'Clear Priority Path',
        popupMessage: 'Running on clear signal aspects.',
        highlightType: 'station',
      },
    ];
  }

  if (trainNo === '12821') {
    if (isSER) {
      return [
        {
          id: 'cause-ser-1',
          title: 'Freight Precedence Ahead',
          tag: '~14 min delay',
          tagType: 'confirmed',
          explanation:
            'A slow goods train is ahead toward Mecheda, adding about 14 mins to your journey.',
          locationName: 'Between Santragachi & Uluberia',
          coordinates: [88.196, 22.525],
          popupTitle: 'Goods Freight Precedence',
          popupMessage: 'Goods rake regulated on track ahead toward Mecheda.',
          highlightType: 'freight_zone',
        },
        {
          id: 'cause-ser-2',
          title: 'Regulated at Santragachi',
          tag: '~12 min wait',
          tagType: 'projected',
          explanation: 'Your train will pause briefly at Santragachi for line clearance.',
          locationName: 'Santragachi Junction (SRC)',
          coordinates: [88.277, 22.585],
          popupTitle: 'Regulated at Santragachi',
          popupMessage: 'Regulation at Santragachi approach for platform line availability.',
          highlightType: 'cuttack_loop',
        },
      ];
    }

    return [
      {
        id: 'cause-2',
        title: 'Goods Train Ahead',
        tag: '~14 min delay',
        tagType: 'confirmed',
        explanation:
          'A slow goods train is ahead of you toward Bhubaneswar, adding about 14 mins to your journey.',
        locationName: 'Between Cuttack & Barang',
        coordinates: [85.856, 20.431],
        popupTitle: 'Goods Train Ahead',
        popupMessage:
          'A slow goods train is ahead of you toward Bhubaneswar, adding about 14 mins to your journey.',
        highlightType: 'freight_zone',
      },
      {
        id: 'cause-1',
        title: 'Waiting at Cuttack for Vande Bharat',
        tag: '~12 min wait',
        tagType: 'projected',
        explanation:
          'Your train will pause briefly at Cuttack so the faster 22895 Vande Bharat can pass ahead.',
        locationName: 'Cuttack Junction (CTC)',
        coordinates: [85.8829, 20.4625],
        popupTitle: 'Waiting at Cuttack for Vande Bharat',
        popupMessage:
          'Your train will pause briefly at Cuttack so the faster 22895 Vande Bharat can pass ahead.',
        highlightType: 'cuttack_loop',
      },
    ];
  }

  if (trainNo === '22895') {
    return [
      {
        id: 'cause-vande-1',
        title: 'Clear route ahead',
        tag: 'Clear route',
        tagType: 'clear',
        explanation: 'No delays reported ahead—track is clear.',
        locationName: isSER ? 'Santragachi – Uluberia Sector' : 'Nergundi – Barang Sector',
        coordinates: isSER ? [88.196, 22.525] : [85.9200, 20.5500],
        popupTitle: 'Clear Priority Path',
        popupMessage: 'Running high-speed with clear automated signal clearance.',
        highlightType: 'station',
      },
    ];
  }

  if (trainNo === '12822') {
    return [
      {
        id: 'cause-steel-up',
        title: 'Routine speed regulation',
        tag: 'Minor (+4m)',
        tagType: 'confirmed',
        explanation:
          'Operating on clear signal aspects towards Howrah with normal commuter regulation.',
        locationName: 'Panskura – Mecheda Approach',
        coordinates: [87.86, 22.42],
        popupTitle: 'Commuter Corridor Regulation',
        popupMessage: 'Normal speed regulation along Panskura – Mecheda section.',
        highlightType: 'station',
      },
    ];
  }

  if (trainNo === '18410') {
    return [
      {
        id: 'cause-jagannath-1',
        title: 'Routine speed regulation',
        tag: 'Minor (+5m)',
        tagType: 'confirmed',
        explanation: 'Slowed slightly near Bhubaneswar; moving at steady speed.',
        locationName: 'Bhubaneswar North Approach',
        coordinates: [85.8333, 20.2667],
        popupTitle: 'Routine speed regulation',
        popupMessage: 'Slowed slightly near Bhubaneswar; moving at steady speed.',
        highlightType: 'station',
      },
    ];
  }

  return [
    {
      id: 'cause-clean',
      title: 'On-time movement',
      tag: 'Clear route',
      tagType: 'clear',
      explanation: 'No major delays reported along your route.',
      locationName: isSER ? 'Howrah – Kharagpur Trunk' : 'Corridor Section',
      coordinates: isSER ? [87.97, 22.46] : [85.92, 20.58],
      popupTitle: 'Route Clear',
      popupMessage: 'No significant delay factors reported along your active journey.',
      highlightType: null,
    },
  ];
}
