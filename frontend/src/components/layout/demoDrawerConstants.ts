export const CAUSE_OPTIONS_ECOR = [
  { id: 'FREIGHT_BLOCKADE', label: 'Goods / Coal Rake Ahead (+20m block drag)' },
  { id: 'MONSOON_RAIN', label: 'Heavy Monsoon Rain (28 mm/hr + 25% slack loss)' },
  { id: 'TSR_MAINTENANCE', label: 'Track Maintenance / 30 km/h TSR (+14m)' },
  { id: 'SIGNAL_CONGESTION', label: 'Slow Preceding Train / Double-Yellow (+12m)' },
  { id: 'PLATFORM_HOLD', label: 'Terminal Platform / Yard Throat Hold (+10m)' },
  { id: 'KUR_BRANCH_HOLD', label: 'Khurda Road Branch Throat Hold (+15m)' },
  { id: 'OHE_BRAKE_FAULT', label: 'OHE Traction Trip / Brake-Binding (+25m)' },
];

export const CAUSE_OPTIONS_KOLKATA = [
  { id: 'FREIGHT_BLOCKADE', label: 'Goods / Coal Rake Ahead (+20m block drag)' },
  { id: 'MONSOON_RAIN', label: 'Heavy Monsoon Rain (28 mm/hr + 25% slack loss)' },
  { id: 'TSR_MAINTENANCE', label: 'Track Maintenance / 30 km/h TSR (+14m)' },
  { id: 'SIGNAL_CONGESTION', label: 'Santragachi Approach Restrictive Signals (+12m)' },
  { id: 'PLATFORM_HOLD', label: 'Howrah / Kharagpur Platform Throat Hold (+10m)' },
  { id: 'SRC_BRANCH_HOLD', label: 'Santragachi Junction Yard Throat Hold (+15m)' },
  { id: 'OHE_BRAKE_FAULT', label: 'OHE Traction Trip / Brake-Binding (+25m)' },
];

export const CORRIDOR_DEMO_TRAINS = {
  SER_HWH_KGP: [
    { no: '12821', name: 'Steel DN' },
    { no: '22895', name: 'Vande Bharat DN' },
    { no: '12822', name: 'Steel UP' },
  ],
  ECoR_BHC_PURI: [
    { no: '12821', name: 'Dhauli DN' },
    { no: '22895', name: 'Vande Bharat DN' },
    { no: '18410', name: 'Jagannath UP' },
  ],
} as const;
