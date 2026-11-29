// Core domain types for HEATBRIDGE. Shaped so they can map 1:1 to a future REST/DB schema.

export type Role = 'supplier' | 'consumer' | 'both' | 'analyst';
export type Industry =
  | 'Steel' | 'Cement' | 'Chemical' | 'Food Processing' | 'Textile' | 'Paper' | 'Dairy' | 'Pharmaceutical'
  | 'Hospital' | 'Hotel' | 'Residential' | 'Institutional' | 'Other';
export type OrgType = 'industrial' | 'building' | 'institution';
export type OrgRole = 'admin' | 'engineer' | 'viewer';
export interface OrgProfile {
  type: OrgType;
  legalName: string;
  gstin: string;
  cin: string; // CIN or Udyam registration number
  licence: string; // factory licence / building occupancy certificate no.
  docs: string[]; // uploaded file names (files are not stored in the demo)
  kyc: 'pending' | 'verified' | 'rejected';
  submittedAt: string;
  domain: string; // official email domain; employees must sign up with it
  joinCode: string; // company access code the admin shares with employees
  signatory: string; // authority of the person who registered the company
  pollutionDoc?: PollutionDoc | null;
}
export type Verification = 'verified' | 'self-reported' | 'unverified';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string; // demo only — a real backend would store a salted hash
  role: Role;
  title: string;
  phone: string;
  facilityId: string | null;
  demo?: boolean;
  teamOnly?: boolean; // demo team member, hidden from the account switcher
  orgRole?: OrgRole;
  status?: 'active' | 'invited' | 'pending' | 'rejected';
  employeeId?: string;
  requestedAt?: string;
  notifyPrefs: { matches: boolean; messages: boolean; hotspots: boolean; billing: boolean };
}

export interface Facility {
  id: string;
  name: string;
  industry: Industry;
  x: number; // km east in the fictional demo-region grid
  y: number; // km north in the fictional demo-region grid
  address: string;
  verification: Verification;
  description: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  ownerUserId: string | null;
  employees?: string;
  org?: OrgProfile;
  pollution?: PollutionReport; // State Pollution Control Board records (simulated in the demo)
}

export type SourceType =
  | 'Blast furnace exhaust gas' | 'Coke oven flue gas' | 'Sinter plant exhaust' | 'Reheating furnace exhaust'
  | 'Boiler exhaust' | 'Industrial cooling water' | 'Kiln exhaust' | 'Other waste-heat stream';
export type Medium = 'gas' | 'liquid' | 'steam';
export type Pattern = 'continuous' | 'batch' | 'intermittent';
export type Seasonal = 'low' | 'medium' | 'high';
export type ReuseStatus = 'no' | 'partial' | 'full';
export type Contaminant = 'none' | 'dust' | 'corrosive' | 'toxic';

export interface HeatSource {
  id: string;
  facilityId: string;
  label: string;
  type: SourceType;
  medium: Medium;
  tempC: number | null;
  powerKW: number | null;
  flow: string; // free text, e.g. "48,000 Nm³/h"
  hoursPerDay: number | null;
  daysPerYear: number | null;
  pattern: Pattern;
  seasonal: Seasonal;
  existingRecovery: string;
  reuse: ReuseStatus;
  contaminant: Contaminant;
  safetyNotes: string;
  createdAt: string;
  // engineering fields (Implementation Guide §2)
  returnMaxC?: number | null; // supplier's maximum acceptable return temperature
  flowKgS?: number | null;
  cp?: number | null;
  pressureBarG?: number | null;
  gasComposition?: string; // e.g. "N₂ 72 %, CO₂ 14 %, H₂O 8 %, O₂ 6 %"
  sulphurBearing?: boolean;
  acidDewPointC?: number | null;
  fuelGas?: boolean; // toxic / flammable fuel gas (BF gas, CO gas) — not waste heat
  sourceSideExchanger?: boolean;
  availabilityPct?: number | null;
  currentDisposalCostPerMWh?: number | null; // cooling-tower / fan cost the supplier saves
}

export type Consistency = 'strict' | 'moderate' | 'flexible';
export type Fuel = 'natural_gas' | 'coal' | 'fuel_oil' | 'lpg' | 'electricity' | 'biomass';

export interface HeatDemand {
  id: string;
  facilityId: string;
  process: string;
  category: string;
  tempC: number | null;
  powerKW: number | null;
  hoursPerDay: number | null;
  daysPerYear: number | null;
  currentMethod: string;
  fuel: Fuel;
  annualSpendINR: number | null;
  consistency: Consistency;
  seasonal: string;
  hazardousArea: boolean;
  notes: string;
  createdAt: string;
  // engineering fields (Implementation Guide §2)
  minLoadKW?: number | null;
  boilerEff?: number | null; // 0–1
  fuelPricePerUnit?: number | null; // ₹ per kg / SCM / kWh of the current fuel
  returnC?: number | null;
  isCooling?: boolean; // demand served through an absorption chiller
}

export type HotspotStatus = 'unverified' | 'investigating' | 'matched' | 'dismissed';
export interface Hotspot {
  id: string;
  name: string;
  x: number;
  y: number;
  anomalyK: number; // surface-temperature anomaly vs local background (simulated)
  observed: string; // ISO date of (simulated) scene
  source: string;
  confidence: 'low' | 'medium' | 'high';
  status: HotspotStatus;
  linkedFacilityId: string | null;
  clusterId: string | null;
  notes: string;
  isNew?: boolean;
}

export interface Cluster {
  id: string;
  name: string;
  x: number;
  y: number;
  r: number; // km radius
  dominant: string;
  facilityCount: number; // mapped footprints, registered or not
  source: string;
  updated: string;
  confidence: 'low' | 'medium' | 'high';
  verification: Verification;
  discovered: string;
}

export interface Connection {
  id: string;
  fromUserId: string;
  toFacilityId: string;
  fromFacilityId: string | null;
  sourceId: string | null;
  demandId: string | null;
  score: number | null;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
  conversationId: string | null;
}

export type MessageKind = 'text' | 'facility' | 'info-request' | 'proposal' | 'system';
export interface Message {
  id: string;
  conversationId: string;
  senderFacilityId: string | null; // null = system
  kind: MessageKind;
  text: string;
  payload?: Record<string, unknown>;
  createdAt: string;
  simulated?: boolean;
}
export interface Conversation {
  id: string;
  facilityIds: [string, string];
  subject: string;
  status: 'exploring' | 'technical-review' | 'negotiating' | 'agreement' | 'completed';
  updatedAt: string;
  unreadFor: string[]; // facility ids with unread messages
}

export interface Notification {
  id: string;
  userId: string | 'all';
  kind: 'match' | 'connection' | 'accepted' | 'message' | 'report' | 'billing' | 'hotspot' | 'system';
  title: string;
  body: string;
  route: string;
  createdAt: string;
  read: boolean;
}

export interface Collaboration {
  id: string;
  supplierFacilityId: string;
  consumerFacilityId: string;
  title: string;
  status: 'completed' | 'active';
  completedAt: string | null;
  heatMWhPerYear: number;
  verifiedBy: string;
}

export interface Review {
  id: string;
  collaborationId: string;
  authorFacilityId: string;
  subjectFacilityId: string;
  rating: number;
  title: string;
  body: string;
  createdAt: string;
}

export interface Flag {
  id: string;
  reporterUserId: string;
  targetFacilityId: string;
  field: string;
  details: string;
  status: 'submitted' | 'under review';
  createdAt: string;
}

export interface Invoice {
  id: string;
  number: string;
  userId: string;
  date: string;
  description: string;
  amountINR: number;
  status: 'paid' | 'due' | 'failed' | 'refunded';
  method: string;
}

export interface Subscription {
  userId: string;
  plan: 'free' | 'professional' | 'enterprise';
  cycle: 'monthly' | 'annual';
  status: 'active' | 'cancelled' | 'trial';
  renewsOn: string | null;
  addOns: string[];
}

export interface SavedReport {
  id: string;
  userId: string;
  title: string;
  sourceId: string;
  demandId: string;
  createdAt: string;
  score: number;
}

export interface FeasibilityInputs {
  powerKW: number;
  usableFraction: number; // 0-1
  hoursPerYear: number;
  efficiency: number; // 0-1 heat-transfer efficiency incl. transport losses
  altCostPerKWh: number; // INR per kWh of thermal energy displaced
  fuel: Fuel;
  boilerEfficiency: number; // efficiency of the displaced boiler/heater
  infraCost: number; // INR (heat exchangers, controls, integration)
  pipelineKm: number;
  pipelineCostPerKm: number; // INR per km
  maintenancePct: number; // % of capex per year
  opexPerYear: number; // INR per year (pumping, staff, monitoring)
}

export type OutageCause = 'Equipment failure' | 'Power trip' | 'Process upset' | 'Raw-material shortage' | 'Scheduled maintenance' | 'Safety inspection' | 'Other';
export interface Outage {
  id: string;
  sourceId: string;
  start: string; // ISO; may be in the future for an announced planned shutdown
  hours: number;
  planned: boolean;
  cause: OutageCause;
  notes: string;
  reportedBy: string | null; // user id; null = imported history (simulated)
  simulated?: boolean;
}

export type AssetType = 'Heat exchanger' | 'Pipeline' | 'Pumps' | 'Insulation' | 'Heat meter' | 'Valves & controls';
export interface MaintDone { date: string; by: string; note: string }
export interface MaintTask {
  id: string;
  facilityId: string; // who carries out the work
  sourceId: string | null;
  exchange: string; // the heat link the asset serves, e.g. "Granite Ridge → Riverbend"
  asset: string;
  assetType: AssetType;
  task: string;
  intervalDays: number;
  durationH: number;
  needsShutdown: boolean; // heat supply stops while the work is done
  history: MaintDone[]; // completions, newest first
  shutdownScheduledFor?: string | null; // ISO, when a planned shutdown was announced for this task
}

export interface StackReport {
  id: string;
  attachedTo: SourceType; // which process the stack serves
  tempC: number;
  flowNm3h: number;
  pm: number; so2: number; nox: number; // mg/Nm³, last monitoring
  limits: { pm: number; so2: number; nox: number };
  monitored: string; // ISO date of last stack monitoring
}
export interface PollutionReport {
  authority: string;
  holder: string; // name of the consent holder in the board register
  issuedOn: string;
  verificationCode: string; // printed on the certificate / in its QR code
  ctoNumber: string; // consent to operate
  ctoValidUntil: string;
  category: 'Red' | 'Orange' | 'Green' | 'White';
  capacity: string; // production capacity stated in the consent
  fuel: { name: string; amount: number; unit: string; kWhPerUnit: number }[];
  boilerCapacityKW?: number;
  cems: boolean; // online continuous emission monitoring connected
  stacks: StackReport[];
  violations: { date: string; parameter: string; value: number; limit: number; action: string }[];
}
/** What the company uploaded and typed in from its pollution documents (checked against the register). */
export interface PollutionDoc {
  fileName: string; sizeKB: number; mime: string; sha256: string;
  ctoNumber: string; holderName: string; validUntil: string; issuedOn: string; category: PollutionReport['category']; verificationCode: string;
  stack?: { fileName: string; sha256: string; lab: string; reportDate: string; stackId: string; attachedTo: SourceType | ''; tempC: number | null; flowNm3h: number | null } | null;
  uploadedAt: string;
}
export interface DemandClaim { process: string; tempC: number; powerKW: number; hoursPerDay: number; daysPerYear: number; fuel: Fuel; annualSpendINR: number | null }

export interface HeatClaim { type: SourceType; medium: Medium; tempC: number; powerKW: number; flow: string }
export interface Registration {
  id: string;
  legalName: string;
  plantName: string;
  industry: Industry;
  gstin: string;
  cin: string;
  licence: string;
  email: string;
  phone: string;
  address: string;
  state: string; // state named in the address
  x: number; y: number;
  docs: string[];
  signatory: string;
  claims: HeatClaim[];
  demandClaims?: DemandClaim[];
  pollution: PollutionReport | null; // what the board register says (null = not found)
  pollutionDoc: PollutionDoc | null; // what the applicant uploaded
  submittedAt: string;
  status: 'pending' | 'approved' | 'needs-info' | 'rejected';
  reviewNote?: string;
}

export interface AppState {
  version: number;
  users: User[];
  currentUserId: string | null;
  facilities: Facility[];
  sources: HeatSource[];
  demands: HeatDemand[];
  hotspots: Hotspot[];
  clusters: Cluster[];
  connections: Connection[];
  conversations: Conversation[];
  messages: Message[];
  notifications: Notification[];
  savedMatches: { userId: string; sourceId: string; demandId: string; savedAt: string }[];
  collaborations: Collaboration[];
  reviews: Review[];
  flags: Flag[];
  invoices: Invoice[];
  subscriptions: Subscription[];
  reports: SavedReport[];
  outages: Outage[];
  maintenance: MaintTask[];
  engOverrides?: Record<string, number>; // edited engineering defaults (settings)
  registrations: Registration[];
  lastScan: string | null;
}
