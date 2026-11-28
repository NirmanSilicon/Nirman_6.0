// FICTIONAL DEMO DATA. Every company, person, location and observation below is invented for
// demonstration. None of these facilities are real businesses and HEATBRIDGE has no partnerships.
import type { AppState, MaintTask, Outage, OutageCause, PollutionDoc, PollutionReport, Registration } from '../types';

export const REGION_NAME = 'Varuna Industrial Corridor';
export const REGION_NOTE = 'Fictional demo region — schematic, not real geography';
export const SIM_SOURCE = 'SIMULATED · modelled on a Landsat 8/9 TIRS-style land-surface-temperature anomaly product';
export const OSM_SOURCE = 'SIMULATED · modelled on OpenStreetMap landuse=industrial footprints';

const prefs = { matches: true, messages: true, hotspots: true, billing: true };

// SIMULATED shutdown history, placed relative to the moment the demo data is created so the
// "last 12 months" view always has data. Each entry: [months ago, duration h, cause, planned?, note].
type Ev = [number, number, OutageCause, boolean, string];
const OUTAGE_HISTORY: Record<string, Ev[]> = {
  's-iv-reheat': [
    [1.5, 9, 'Equipment failure', false, 'Combustion-air fan bearing failure'], [4.8, 14, 'Process upset', false, 'Mill cobble — furnace held at low fire'],
    [8.9, 7, 'Power trip', false, 'Grid dip tripped the furnace burners'], [13.0, 11, 'Equipment failure', false, 'Recuperator tube leak'],
    [16.5, 8, 'Power trip', false, 'Substation fault'], [3.0, 96, 'Scheduled maintenance', true, 'Hearth repair'], [9.0, 72, 'Scheduled maintenance', true, 'Burner overhaul'],
  ],
  's-iv-coke': [
    [6.2, 10, 'Equipment failure', false, 'Pusher-machine breakdown'], [14.8, 6, 'Power trip', false, 'Grid dip'], [7.0, 120, 'Scheduled maintenance', true, 'Battery heating-wall repair'],
  ],
  's-iv-cw': [
    [2.3, 5, 'Power trip', false, 'Pump-house trip'], [9.7, 7, 'Equipment failure', false, 'Cooling-water pump seal failure'], [15.5, 6, 'Process upset', false, 'Mill stoppage'],
    [4.0, 48, 'Scheduled maintenance', true, 'Pump-house maintenance'], [10.0, 48, 'Scheduled maintenance', true, 'Pipe-rack inspection'],
  ],
  's-gr-kiln': [
    [0.3, 22, 'Equipment failure', false, 'Kiln shell hot spot — refractory failure'], [1.1, 16, 'Raw-material shortage', false, 'Limestone supply interrupted'],
    [1.9, 30, 'Equipment failure', false, 'Preheater cyclone blockage'], [2.6, 12, 'Power trip', false, 'Grid failure'],
    [3.4, 18, 'Process upset', false, 'Kiln ring formation'], [4.6, 26, 'Equipment failure', false, 'ID-fan vibration trip'],
    [7.5, 14, 'Power trip', false, 'Grid failure'], [10.2, 20, 'Raw-material shortage', false, 'Coal shortage'],
    [13.6, 16, 'Equipment failure', false, 'Clinker-cooler grate failure'], [16.8, 12, 'Power trip', false, 'Grid failure'],
    [8.0, 336, 'Scheduled maintenance', true, 'Annual kiln shutdown and refractory relining'],
  ],
  's-cp-boiler': [
    [0.9, 4, 'Power trip', false, 'Burner management trip'], [3.7, 6, 'Equipment failure', false, 'Feed-water pump failure'],
    [6.4, 3, 'Process upset', false, 'Low steam demand — boiler on standby'], [10.8, 5, 'Safety inspection', false, 'Unscheduled statutory inspection'],
    [13.9, 4, 'Power trip', false, 'Grid dip'], [17.2, 6, 'Equipment failure', false, 'Economiser leak'], [6.0, 96, 'Scheduled maintenance', true, 'Annual boiler inspection'],
  ],
};
// one announced planned shutdown in the near future, to show advance notice to buyers
const UPCOMING: [string, number, number, string][] = [['s-iv-reheat', 18, 48, 'Planned roll-change and furnace inspection']];

function seedOutages(now = Date.now()): Outage[] {
  const out: Outage[] = [];
  for (const [sid, evs] of Object.entries(OUTAGE_HISTORY)) evs.forEach(([m, h, cause, planned, notes], i) => {
    const t = new Date(now - m * 30.44 * 86400000); t.setUTCHours((i * 7 + 3) % 24, 0, 0, 0);
    out.push({ id: `o-${sid}-${i}`, sourceId: sid, start: t.toISOString(), hours: h, planned, cause, notes, reportedBy: null, simulated: true });
  });
  UPCOMING.forEach(([sid, days, h, notes], i) => {
    const t = new Date(now + days * 86400000); t.setUTCHours(0, 30, 0, 0);
    out.push({ id: `o-up-${i}`, sourceId: sid, start: t.toISOString(), hours: h, planned: true, cause: 'Scheduled maintenance', notes, reportedBy: 'u-arjun', simulated: true });
  });
  return out.sort((a, b) => b.start.localeCompare(a.start));
}

// SIMULATED maintenance plans for heat-exchange assets. Completions are placed relative to "now".
// [facility, source, exchange, asset, type, task, interval d, duration h, needs shutdown, days-ago of completions (newest first)]
type MT = [string, string | null, string, string, MaintTask['assetType'], string, number, number, boolean, number[]];
const MAINT: MT[] = [
  ['f-ironvale', 's-iv-reheat', 'Ironvale → Loomcraft (in development)', 'HX-101 exhaust gas heat exchanger', 'Heat exchanger', 'Soot & dust blowing of finned tubes', 14, 2, false, [17, 31, 52, 66]],
  ['f-ironvale', 's-iv-reheat', 'Ironvale → Loomcraft (in development)', 'HX-101 exhaust gas heat exchanger', 'Heat exchanger', 'Internal inspection & chemical cleaning', 180, 48, true, [162, 345]],
  ['f-ironvale', 's-iv-reheat', 'Ironvale → Loomcraft (in development)', 'P-101 A/B circulation pumps', 'Pumps', 'Bearing lubrication & vibration check', 30, 3, false, [11, 40, 72]],
  ['f-ironvale', 's-iv-reheat', 'Ironvale → Loomcraft (in development)', 'HM-101 heat meter', 'Heat meter', 'Calibration against reference meter', 365, 4, false, [300]],
  ['f-ironvale', 's-iv-cw', 'Mill cooling-water loop', 'PHE-201 plate heat exchanger', 'Heat exchanger', 'Strainer & plate cleaning', 30, 6, false, [24, 55, 86]],
  ['f-granite', 's-gr-kiln', 'Granite Ridge → Riverbend Paper', 'WHR-1 kiln-gas heat exchanger', 'Heat exchanger', 'Dust hopper clearing & rapper check', 7, 1, false, [9, 16, 27, 34]],
  ['f-granite', 's-gr-kiln', 'Granite Ridge → Riverbend Paper', 'WHR-1 kiln-gas heat exchanger', 'Heat exchanger', 'Tube thickness survey & refractory inspection', 365, 120, true, [330]],
  ['f-granite', 's-gr-kiln', 'Granite Ridge → Riverbend Paper', '6.2 km buried hot-water pipeline', 'Pipeline', 'Thermal-camera leak & insulation survey', 90, 8, false, [121, 210]],
  ['f-granite', 's-gr-kiln', 'Granite Ridge → Riverbend Paper', 'Expansion joints & isolation valves', 'Valves & controls', 'Function test of isolation valves', 180, 6, false, [58, 240]],
  ['f-coastline', 's-cp-boiler', 'Coastline → Loomcraft Textiles', 'ECO-1 stack economiser', 'Heat exchanger', 'Acid dew-point corrosion check', 90, 12, true, [78, 170]],
  ['f-coastline', 's-cp-boiler', 'Coastline → Loomcraft Textiles', 'Above-ground pipe rack insulation', 'Insulation', 'Pre-monsoon cladding & insulation repair', 365, 16, false, [190]],
];
function seedMaintenance(now = Date.now()): MaintTask[] {
  const by: Record<string, string> = { 'f-ironvale': 'Ironvale maintenance team', 'f-granite': 'Granite Ridge utilities', 'f-coastline': 'Coastline O&M contractor' };
  return MAINT.map(([facilityId, sourceId, exchange, asset, assetType, task, intervalDays, durationH, needsShutdown, ago], i) => ({
    id: `mt-${i + 1}`, facilityId, sourceId, exchange, asset, assetType, task, intervalDays, durationH, needsShutdown, shutdownScheduledFor: null,
    history: ago.map((d) => ({ date: new Date(now - d * 86400000).toISOString(), by: by[facilityId], note: 'Completed (simulated record)' })),
  }));
}

// Pending company registrations awaiting the trust team (FICTIONAL). One looks genuine, one has
// classic fake-registration signs, one probably has honest mistakes.
function seedRegistrations(now = Date.now()): Registration[] {
  const ago = (h: number) => new Date(now - h * 3600000).toISOString();
  return [
    { id: 'rg-1', legalName: 'Kalinga Ferro Castings Pvt Ltd (fictional)', plantName: 'Kalinga Ferro — Foundry Unit 2', industry: 'Steel', gstin: '21AAACK7319D1Z2', cin: 'U27100OR2011PTC013452', licence: 'FL/ODI/2011/4471',
      email: 'utilities.head@kalingaferro.demo', phone: '+91 90000 00021', address: 'Plot 14, Foundry Lane, Varuna Junction, Odisha (fictional)', state: 'Odisha', x: 15.5, y: 21, docs: ['GST certificate.pdf', 'Board authorisation letter.pdf', 'Factory licence.pdf'],
      signatory: 'Head of Utilities (authorised signatory)', claims: [{ type: 'Industrial cooling water', medium: 'liquid', tempC: 55, powerKW: 1200, flow: '≈ 60 m³/h' }], submittedAt: ago(5), status: 'pending', pollution: REG_POLLUTION['rg-1'], pollutionDoc: DOCS['rg-1'] },
    { id: 'rg-2', legalName: 'Shree Ganesh Thermal Solutions Pvt Ltd (fictional)', plantName: 'SG Thermal — Unit 1', industry: 'Other', gstin: '27ABJPG4410Q1ZF', cin: '', licence: '',
      email: 'sgthermal.sales@gmail.com', phone: '+91 90000 00001', address: 'Near Bus Stand, Varuna Junction, Odisha (fictional)', state: 'Odisha', x: 21, y: 19.5, docs: ['GST certificate.pdf'],
      signatory: 'Sales manager', claims: [{ type: 'Boiler exhaust', medium: 'gas', tempC: 650, powerKW: 15000, flow: '≈ 20,000 Nm³/h' }], submittedAt: ago(26), status: 'pending', pollution: REG_POLLUTION['rg-2'], pollutionDoc: DOCS['rg-2'] },
    { id: 'rg-3', legalName: 'Coastal Agro Exports Ltd (fictional)', plantName: 'Coastal Agro — Cold Store & Processing', industry: 'Food Processing', gstin: '21AAACC2208H1ZA', cin: 'U01403OR2016PLC020113', licence: 'FL/ODI/2016/1180',
      email: 'plant@coastalagro.demo', phone: '+91 90000 00023', address: 'Coastal Highway, km 41, Odisha (fictional)', state: 'Odisha', x: 74, y: 58, docs: ['GST certificate.pdf', 'Factory licence.pdf'],
      signatory: 'Plant engineer', claims: [{ type: 'Boiler exhaust', medium: 'gas', tempC: 210, powerKW: 900, flow: '≈ 18,000 Nm³/h' }], submittedAt: ago(50), status: 'pending', pollution: REG_POLLUTION['rg-3'], pollutionDoc: DOCS['rg-3'],
      demandClaims: [{ process: 'Parboiling & drying', tempC: 120, powerKW: 2600, hoursPerDay: 16, daysPerYear: 300, fuel: 'biomass', annualSpendINR: 12000000 }] },
  ];
}

// SIMULATED State Pollution Control Board records: consent to operate (CTO), fuel permitted, stack
// monitoring and violations. In production these would come from the board's consent register and
// CPCB online continuous emission monitoring. Dates are relative to "now".
const SPCB = 'State Pollution Control Board, Odisha (simulated record)';
const daysFromNow = (d: number) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
const LIM_STEEL = { pm: 50, so2: 600, nox: 400 }, LIM_CEMENT = { pm: 30, so2: 100, nox: 600 }, LIM_BOILER = { pm: 50, so2: 600, nox: 300 };
function pollutionFor(id: string): PollutionReport | undefined {
  const P: Record<string, PollutionReport> = {
    'f-ironvale': { authority: SPCB, holder: 'Ironvale Steel Works Pvt Ltd (fictional)', issuedOn: daysFromNow(-210), verificationCode: 'OSPCB-7Q4K-21XM', ctoNumber: 'CTO/IND-RED/2024/0412', ctoValidUntil: daysFromNow(520), category: 'Red', capacity: '1.2 Mt/yr hot-rolled coil',
      fuel: [{ name: 'Coking & PCI coal', amount: 4000, unit: 't/day', kWhPerUnit: 4650 }, { name: 'Natural gas (reheating furnaces)', amount: 180000, unit: 'Sm³/day', kWhPerUnit: 10.5 }], cems: true,
      stacks: [
        { id: 'S-07', attachedTo: 'Reheating furnace exhaust', tempC: 410, flowNm3h: 53500, pm: 22, so2: 85, nox: 210, limits: LIM_STEEL, monitored: daysFromNow(-24) },
        { id: 'S-03', attachedTo: 'Coke oven flue gas', tempC: 255, flowNm3h: 60000, pm: 31, so2: 410, nox: 290, limits: LIM_STEEL, monitored: daysFromNow(-24) },
      ], violations: [] },
    'f-sunrise': { authority: SPCB, holder: 'Sunrise Agro Foods Ltd (fictional)', issuedOn: daysFromNow(-430), verificationCode: 'OSPCB-3HD9-88KA', ctoNumber: 'CTO/IND-ORG/2023/1187', ctoValidUntil: daysFromNow(300), category: 'Orange', capacity: '220 t/day fruit & vegetable processing',
      fuel: [{ name: 'Natural gas (steam boiler)', amount: 8000, unit: 'Sm³/day', kWhPerUnit: 10.5 }], boilerCapacityKW: 4000, cems: false,
      stacks: [{ id: 'S-01', attachedTo: 'Boiler exhaust', tempC: 175, flowNm3h: 9000, pm: 8, so2: 2, nox: 95, limits: LIM_BOILER, monitored: daysFromNow(-60) }], violations: [] },
    'f-granite': { authority: SPCB, holder: 'Granite Ridge Cement Ltd (fictional)', issuedOn: daysFromNow(-955), verificationCode: 'OSPCB-K2P7-04RC', ctoNumber: 'CTO/IND-RED/2022/0088', ctoValidUntil: daysFromNow(140), category: 'Red', capacity: '1.0 Mt/yr clinker',
      fuel: [{ name: 'Coal & pet coke (kiln)', amount: 600, unit: 't/day', kWhPerUnit: 4650 }], cems: true,
      stacks: [{ id: 'S-K1', attachedTo: 'Kiln exhaust', tempC: 300, flowNm3h: 285000, pm: 36, so2: 70, nox: 540, limits: LIM_CEMENT, monitored: daysFromNow(-9) }],
      violations: [
        { date: daysFromNow(-40), parameter: 'PM (kiln stack)', value: 64, limit: 30, action: 'Show-cause notice issued' },
        { date: daysFromNow(-150), parameter: 'PM (kiln stack)', value: 41, limit: 30, action: 'Warning letter' },
      ] },
    'f-coastline': { authority: SPCB, holder: 'Coastline Petrochem Ltd (fictional)', issuedOn: daysFromNow(-320), verificationCode: 'OSPCB-9VX1-55CP', ctoNumber: 'CTO/IND-RED/2023/0640', ctoValidUntil: daysFromNow(410), category: 'Red', capacity: '45,000 t/yr solvents & resins',
      fuel: [{ name: 'Furnace oil (boilers & heaters)', amount: 30, unit: 'kL/day', kWhPerUnit: 10500 }], boilerCapacityKW: 9000, cems: true,
      stacks: [{ id: 'S-B2', attachedTo: 'Boiler exhaust', tempC: 185, flowNm3h: 33000, pm: 34, so2: 520, nox: 240, limits: LIM_BOILER, monitored: daysFromNow(-31) }],
      violations: [{ date: daysFromNow(-200), parameter: 'SO₂ (boiler stack)', value: 690, limit: 600, action: 'Warning letter' }] },
  };
  return P[id];
}
const REG_POLLUTION: Record<string, PollutionReport | null> = {
  'rg-1': { authority: SPCB, holder: 'Kalinga Ferro Castings Pvt Ltd (fictional)', issuedOn: daysFromNow(-485), verificationCode: 'OSPCB-5TF2-31KF', ctoNumber: 'CTO/IND-RED/2021/0931', ctoValidUntil: daysFromNow(610), category: 'Red', capacity: '36,000 t/yr ferrous castings',
    fuel: [{ name: 'Electricity (induction furnaces)', amount: 900, unit: 'MWh/day', kWhPerUnit: 1000 }], cems: true, stacks: [], violations: [] },
  'rg-2': null, // no consent to operate found
  'rg-3': { authority: SPCB, holder: 'Coastal Agro Exports Ltd (fictional)', issuedOn: daysFromNow(-1255), verificationCode: 'OSPCB-1AE6-72CA', ctoNumber: 'CTO/IND-ORG/2019/2214', ctoValidUntil: daysFromNow(-160), category: 'Orange', capacity: '60 t/day rice & spice processing',
    fuel: [{ name: 'Rice husk (biomass boiler)', amount: 30, unit: 't/day', kWhPerUnit: 3500 }], boilerCapacityKW: 3500, cems: false,
    stacks: [{ id: 'S-01', attachedTo: 'Boiler exhaust', tempC: 205, flowNm3h: 17500, pm: 92, so2: 15, nox: 120, limits: { pm: 115, so2: 600, nox: 300 }, monitored: daysFromNow(-210) }], violations: [] },
};

// SIMULATED uploads: what each company submitted from its pollution documents. Hashes stand in for the
// SHA-256 of the uploaded file (the real signup form computes it in the browser).
const H = (k: string) => Array.from({ length: 64 }, (_, i) => '0123456789abcdef'[(k.charCodeAt(i % k.length) * 31 + i * 17) % 16]).join('');
const LAB_OK = 'Eastern Analytical Services (NABL-accredited, simulated)';
const DOCS: Record<string, PollutionDoc> = {
  'f-ironvale': { fileName: 'Ironvale_CTO_2024.pdf', sizeKB: 412, mime: 'application/pdf', sha256: H('ironvale-cto'), ctoNumber: 'CTO/IND-RED/2024/0412', holderName: 'Ironvale Steel Works Pvt Ltd', validUntil: daysFromNow(520), issuedOn: daysFromNow(-210), category: 'Red', verificationCode: 'OSPCB-7Q4K-21XM',
    stack: { fileName: 'Stack_S-07_report.pdf', sha256: H('ironvale-s07'), lab: LAB_OK, reportDate: daysFromNow(-24), stackId: 'S-07', attachedTo: 'Reheating furnace exhaust', tempC: 410, flowNm3h: 53500 }, uploadedAt: daysFromNow(-140) },
  'f-sunrise': { fileName: 'Sunrise_Consent_to_Operate.pdf', sizeKB: 288, mime: 'application/pdf', sha256: H('sunrise-cto'), ctoNumber: 'CTO/IND-ORG/2023/1187', holderName: 'Sunrise Agro Foods Ltd', validUntil: daysFromNow(300), issuedOn: daysFromNow(-430), category: 'Orange', verificationCode: 'OSPCB-3HD9-88KA', stack: null, uploadedAt: daysFromNow(-150) },
  'f-granite': { fileName: 'GraniteRidge_CTO.pdf', sizeKB: 530, mime: 'application/pdf', sha256: H('granite-cto'), ctoNumber: 'CTO/IND-RED/2022/0088', holderName: 'Granite Ridge Cement Ltd', validUntil: daysFromNow(140), issuedOn: daysFromNow(-955), category: 'Red', verificationCode: 'OSPCB-K2P7-04RC',
    stack: { fileName: 'Kiln_stack_monitoring.pdf', sha256: H('granite-k1'), lab: LAB_OK, reportDate: daysFromNow(-9), stackId: 'S-K1', attachedTo: 'Kiln exhaust', tempC: 300, flowNm3h: 285000 }, uploadedAt: daysFromNow(-160) },
  'rg-1': { fileName: 'KFC_Consent_Order.pdf', sizeKB: 365, mime: 'application/pdf', sha256: H('kalinga-cto'), ctoNumber: 'CTO/IND-RED/2021/0931', holderName: 'Kalinga Ferro Castings Pvt Ltd', validUntil: daysFromNow(610), issuedOn: daysFromNow(-485), category: 'Red', verificationCode: 'OSPCB-5TF2-31KF', stack: null, uploadedAt: daysFromNow(0) },
  // copied another company's certificate (same file), edited the expiry date, invented a lab report
  'rg-2': { fileName: 'consent_certificate_final.jpg', sizeKB: 96, mime: 'image/jpeg', sha256: H('granite-cto'), ctoNumber: 'CTO/IND-RED/2022/0088', holderName: 'Shree Ganesh Thermal Solutions Pvt Ltd', validUntil: '2029-12-31', issuedOn: daysFromNow(-955), category: 'Orange', verificationCode: 'SPCB-0000-1111',
    stack: { fileName: 'stack_test.jpg', sha256: H('sg-stack'), lab: 'QuickCheck Env Testing', reportDate: daysFromNow(-800), stackId: 'S-1', attachedTo: 'Boiler exhaust', tempC: 650, flowNm3h: 20000 }, uploadedAt: daysFromNow(-1) },
  // honest: uploaded the expired consent, no renewal acknowledgement; stack report a bit old
  'rg-3': { fileName: 'CoastalAgro_CTO_2019.pdf', sizeKB: 240, mime: 'application/pdf', sha256: H('coastal-cto'), ctoNumber: 'CTO/IND-ORG/2019/2214', holderName: 'Coastal Agro Exports Ltd', validUntil: daysFromNow(-160), issuedOn: daysFromNow(-1255), category: 'Orange', verificationCode: 'OSPCB-1AE6-72CA',
    stack: { fileName: 'Boiler_stack_report.pdf', sha256: H('coastal-stack'), lab: LAB_OK, reportDate: daysFromNow(-210), stackId: 'S-01', attachedTo: 'Boiler exhaust', tempC: 205, flowNm3h: 17500 }, uploadedAt: daysFromNow(-2) },
};

// Engineering fields for the screening engine (Implementation Guide §2). FICTIONAL values.
const SRC_ENG: Record<string, Partial<import('../types').HeatSource>> = {
  's-iv-reheat': { returnMaxC: 90, gasComposition: 'N₂ 71 %, H₂O 17 %, CO₂ 9 %, O₂ 3 % (natural-gas combustion)', sulphurBearing: false, acidDewPointC: null, fuelGas: false, sourceSideExchanger: true, availabilityPct: 92, currentDisposalCostPerMWh: 0, pressureBarG: null },
  's-iv-coke': { returnMaxC: 90, gasComposition: 'N₂ 70 %, H₂O 20 %, CO₂ 8 %, SO₂ traces (coke-oven gas burnt in the battery)', sulphurBearing: true, acidDewPointC: 140, fuelGas: false, sourceSideExchanger: true, availabilityPct: 97, currentDisposalCostPerMWh: 0, pressureBarG: null },
  's-iv-cw': { returnMaxC: 32, flowKgS: 216, cp: 4.18, gasComposition: '', sulphurBearing: false, acidDewPointC: null, fuelGas: false, sourceSideExchanger: false, availabilityPct: 96, currentDisposalCostPerMWh: 120, pressureBarG: 3 },
  's-gr-kiln': { returnMaxC: 95, gasComposition: 'N₂ 64 %, CO₂ 26 %, H₂O 6 %, O₂ 4 %, high dust', sulphurBearing: false, acidDewPointC: null, fuelGas: false, sourceSideExchanger: true, availabilityPct: 88, currentDisposalCostPerMWh: 0, pressureBarG: null },
  's-cp-boiler': { returnMaxC: 95, gasComposition: 'N₂ 75 %, CO₂ 12 %, H₂O 10 %, SO₂ (fuel-oil firing)', sulphurBearing: true, acidDewPointC: 140, fuelGas: false, sourceSideExchanger: true, availabilityPct: 96, currentDisposalCostPerMWh: 0, pressureBarG: null },
};
const DEM_ENG: Record<string, Partial<import('../types').HeatDemand>> = {
  'd-sunrise': { minLoadKW: 1600, boilerEff: 0.85, fuelPricePerUnit: 45, returnC: 110 },
  'd-loomcraft': { minLoadKW: 2300, boilerEff: 0.75, fuelPricePerUnit: 5.6, returnC: 60 },
  'd-coastline': { minLoadKW: 8000, boilerEff: 0.85, fuelPricePerUnit: 55, returnC: 280 },
  'd-riverbend': { minLoadKW: 3000, boilerEff: 0.75, fuelPricePerUnit: 5.6, returnC: 95 },
  'd-meadow': { minLoadKW: null, boilerEff: 0.88, fuelPricePerUnit: 70, returnC: 50 },
  'd-helix': { minLoadKW: 450, boilerEff: 0.85, fuelPricePerUnit: 45, returnC: 50 },
  'd-hospital': { minLoadKW: 700, boilerEff: 0.98, fuelPricePerUnit: 8, returnC: 70, isCooling: true },
  'd-township': { minLoadKW: 300, boilerEff: 0.98, fuelPricePerUnit: 8, returnC: 40 },
  'd-granite': { minLoadKW: 600, boilerEff: 0.75, fuelPricePerUnit: 5.6, returnC: 120 },
};

export function createSeed(): AppState {
  const seed: AppState = {
    version: 11,
    currentUserId: null,
    lastScan: '2026-11-10T06:30:00Z',
    users: [
      { id: 'u-arjun', name: 'Arjun Mehta', email: 'arjun@ironvale.demo', password: 'demo1234', role: 'supplier', title: 'Energy Manager', phone: '+91 90000 00001', facilityId: 'f-ironvale', demo: true, orgRole: 'admin', status: 'active', notifyPrefs: { ...prefs } },
      { id: 'u-neha', name: 'Neha Kulkarni', email: 'neha@ironvale.demo', password: 'demo1234', role: 'supplier', title: 'Process Engineer', phone: '+91 90000 00005', facilityId: 'f-ironvale', demo: true, teamOnly: true, orgRole: 'engineer', status: 'active', notifyPrefs: { ...prefs } },
      { id: 'u-sanjay', name: 'Sanjay Patra', email: 'sanjay@ironvale.demo', password: 'demo1234', role: 'supplier', title: 'Shift Engineer, Hot-strip Mill', phone: '+91 90000 00006', facilityId: 'f-ironvale', demo: true, teamOnly: true, orgRole: 'engineer', status: 'pending', employeeId: 'IV-20417', requestedAt: '2026-11-13T10:20:00Z', notifyPrefs: { ...prefs } },
      { id: 'u-imran', name: 'Imran Khan', email: 'imran@ironvale.demo', password: '', role: 'supplier', title: 'Maintenance Lead', phone: '', facilityId: 'f-ironvale', demo: true, teamOnly: true, orgRole: 'viewer', status: 'invited', notifyPrefs: { ...prefs } },
      { id: 'u-priya', name: 'Priya Nair', email: 'priya@sunriseagro.demo', password: 'demo1234', role: 'consumer', title: 'Plant Head', phone: '+91 90000 00002', facilityId: 'f-sunrise', demo: true, orgRole: 'admin', status: 'active', notifyPrefs: { ...prefs } },
      { id: 'u-rahul', name: 'Rahul Verma', email: 'rahul@graniteridge.demo', password: 'demo1234', role: 'both', title: 'Head of Utilities', phone: '+91 90000 00003', facilityId: 'f-granite', demo: true, orgRole: 'admin', status: 'active', notifyPrefs: { ...prefs } },
      { id: 'u-kavya', name: 'Dr. Kavya Rao', email: 'kavya@analyst.demo', password: 'demo1234', role: 'analyst', title: 'Industrial Energy Analyst', phone: '+91 90000 00004', facilityId: null, demo: true, orgRole: 'admin', status: 'active', notifyPrefs: { ...prefs } },
    ],
    facilities: [
      { id: 'f-ironvale', name: 'Ironvale Steel Works', industry: 'Steel', x: 20, y: 20, address: 'Plot 4, Metals Cluster, Varuna Junction (fictional)', verification: 'verified', description: 'Integrated steel plant with coke ovens, reheating furnaces and a hot-strip mill. Fictional demo facility.', contactName: 'Arjun Mehta', contactEmail: 'arjun@ironvale.demo', contactPhone: '+91 90000 00001', ownerUserId: 'u-arjun', employees: '2,400', org: { type: 'industrial', legalName: 'Ironvale Steel Works Pvt Ltd (fictional)', gstin: '21AAACI4821K1ZW', cin: 'DEMO-CIN-0001', licence: 'FL/DEMO/0001', docs: ['GST certificate (demo).pdf', 'Authorisation letter (demo).pdf'], kyc: 'verified', submittedAt: '2026-07-01T09:00:00Z', domain: 'ironvale.demo', joinCode: 'IRON-4821', signatory: 'Director (Operations)' } },
      { id: 'f-sunrise', name: 'Sunrise Agro Foods', industry: 'Food Processing', x: 26.4, y: 24.8, address: 'Unit 12, Agro-Processing Park, East Varuna (fictional)', verification: 'verified', description: 'Fruit pulp, ready meals and dairy-based beverages. Steam and hot water for cooking, pasteurisation and CIP.', contactName: 'Priya Nair', contactEmail: 'priya@sunriseagro.demo', contactPhone: '+91 90000 00002', ownerUserId: 'u-priya', employees: '640', org: { type: 'industrial', legalName: 'Sunrise Agro Foods Ltd (fictional)', gstin: '21AAACS3307F1Z2', cin: 'DEMO-CIN-0002', licence: 'FL/DEMO/0002', docs: ['GST certificate (demo).pdf', 'Authorisation letter (demo).pdf'], kyc: 'verified', submittedAt: '2026-07-01T09:00:00Z', domain: 'sunriseagro.demo', joinCode: 'SUNR-3307', signatory: 'Plant Head' } },
      { id: 'f-loomcraft', name: 'Loomcraft Textiles', industry: 'Textile', x: 12.8, y: 29.6, address: 'Textile Estate Road, North Gate (fictional)', verification: 'verified', description: 'Cotton and blended fabric processing: dyeing, washing and stentering.', contactName: 'Sana Qureshi', contactEmail: 'sana@loomcraft.demo', contactPhone: '+91 90000 00011', ownerUserId: null, employees: '1,100' },
      { id: 'f-coastline', name: 'Coastline Petrochem', industry: 'Chemical', x: 17, y: 16, address: 'Chemical Zone B, Old Port Road (fictional)', verification: 'verified', description: 'Specialty solvents and resins. Hazardous-area (classified zone) plant with fired heaters and boilers.', contactName: 'Vikram Iyer', contactEmail: 'vikram@coastline.demo', contactPhone: '+91 90000 00012', ownerUserId: null, employees: '520' },
      { id: 'f-granite', name: 'Granite Ridge Cement', industry: 'Cement', x: 40, y: 28, address: 'Limestone Belt, Riverside (fictional)', verification: 'verified', description: 'Dry-process clinker line with 5-stage preheater and grate cooler.', contactName: 'Rahul Verma', contactEmail: 'rahul@graniteridge.demo', contactPhone: '+91 90000 00003', ownerUserId: 'u-rahul', employees: '780', org: { type: 'industrial', legalName: 'Granite Ridge Cement Ltd (fictional)', gstin: '21AAACG5590R1Z8', cin: 'DEMO-CIN-0003', licence: 'FL/DEMO/0003', docs: ['GST certificate (demo).pdf', 'Authorisation letter (demo).pdf'], kyc: 'verified', submittedAt: '2026-07-01T09:00:00Z', domain: 'graniteridge.demo', joinCode: 'GRAN-5590', signatory: 'Head of Utilities (authorised signatory)' } },
      { id: 'f-riverbend', name: 'Riverbend Paper Mill', industry: 'Paper', x: 46, y: 35, address: 'Mill Road, Riverside North (fictional)', verification: 'verified', description: 'Kraft and writing paper. Steam for paper-machine dryer sections.', contactName: 'Meera Joshi', contactEmail: 'meera@riverbend.demo', contactPhone: '+91 90000 00013', ownerUserId: null, employees: '900' },
      { id: 'f-meadow', name: 'Meadow Valley Dairy', industry: 'Dairy', x: 27.5, y: 22, address: 'Agro-Processing Park, Gate 2 (fictional)', verification: 'self-reported', description: 'Milk chilling, pasteurisation and packaging. Registration incomplete.', contactName: 'Anil Das', contactEmail: 'anil@meadowvalley.demo', contactPhone: '+91 90000 00014', ownerUserId: null },
      { id: 'f-helix', name: 'Helix Pharma Formulations', industry: 'Pharmaceutical', x: 38, y: 12, address: 'Life Sciences Park, South Varuna (fictional)', verification: 'self-reported', description: 'Oral solid dosage and liquids under GMP. Hot water for process and HVAC reheat.', contactName: 'Ritu Malhotra', contactEmail: 'ritu@helix.demo', contactPhone: '+91 90000 00015', ownerUserId: null },
      { id: 'f-hospital', name: 'Varuna City Hospital', industry: 'Hospital', x: 23.5, y: 17.4, address: 'Hospital Road, Varuna Junction (fictional)', verification: 'verified', description: '350-bed hospital. Hot water, sterilisation and single-effect absorption cooling. Fictional demo building.', contactName: 'Dr. Farah Siddiqui', contactEmail: 'facilities@varunahospital.demo', contactPhone: '+91 90000 00016', ownerUserId: null, employees: '1,200' },
      { id: 'f-township', name: 'Riverside Residency Township', industry: 'Residential', x: 43.5, y: 24.5, address: 'Riverside South, Sector 4 (fictional)', verification: 'self-reported', description: '1,800-apartment township with central hot-water plant. Fictional demo building.', contactName: 'Township facility office', contactEmail: 'fm@riversideresidency.demo', contactPhone: '+91 90000 00017', ownerUserId: null },
      { id: 'f-northfield', name: 'Northfield Alloys', industry: 'Steel', x: 8, y: 8, address: 'Foundry Lane, South-West Varuna (fictional)', verification: 'unverified', description: 'Ferro-alloy and sintering unit. Registered via invite after satellite hotspot flag; data incomplete.', contactName: 'Unknown', contactEmail: 'info@northfield.demo', contactPhone: '—', ownerUserId: null },
    ],
    sources: [
      { id: 's-iv-reheat', facilityId: 'f-ironvale', label: 'Hot-strip mill reheating furnace #2 exhaust', type: 'Reheating furnace exhaust', medium: 'gas', tempC: 420, powerKW: 6200, flow: '≈ 52,000 Nm³/h (downstream of recuperator)', hoursPerDay: 20, daysPerYear: 330, pattern: 'batch', seasonal: 'low', existingRecovery: 'Recuperator preheats combustion air; remaining exhaust is vented', reuse: 'no', contaminant: 'dust', safetyNotes: 'Mill-scale dust; requires filtration or fouling-tolerant exchanger', createdAt: '2026-08-02T10:00:00Z' },
      { id: 's-iv-coke', facilityId: 'f-ironvale', label: 'Coke oven battery flue gas', type: 'Coke oven flue gas', medium: 'gas', tempC: 260, powerKW: 3800, flow: '≈ 61,000 Nm³/h', hoursPerDay: 24, daysPerYear: 350, pattern: 'continuous', seasonal: 'low', existingRecovery: 'Part of the heat is used for coal moisture control', reuse: 'partial', contaminant: 'corrosive', safetyNotes: 'Sulphur compounds — keep gas above acid dew point', createdAt: '2026-08-02T10:05:00Z' },
      { id: 's-iv-cw', facilityId: 'f-ironvale', label: 'Mill cooling-water return', type: 'Industrial cooling water', medium: 'liquid', tempC: 48, powerKW: 9000, flow: '≈ 780 m³/h', hoursPerDay: 24, daysPerYear: 340, pattern: 'continuous', seasonal: 'medium', existingRecovery: 'None — rejected via cooling towers', reuse: 'no', contaminant: 'none', safetyNotes: '', createdAt: '2026-08-03T09:00:00Z' },
      { id: 's-gr-kiln', facilityId: 'f-granite', label: 'Preheater exit gas (after raw mill)', type: 'Kiln exhaust', medium: 'gas', tempC: 310, powerKW: 4100, flow: '≈ 280,000 Nm³/h', hoursPerDay: 24, daysPerYear: 330, pattern: 'continuous', seasonal: 'medium', existingRecovery: 'Part used for raw-material drying in the raw mill', reuse: 'partial', contaminant: 'dust', safetyNotes: 'High dust load; exchanger must tolerate abrasion', createdAt: '2026-07-18T08:00:00Z' },
      { id: 's-cp-boiler', facilityId: 'f-coastline', label: 'Package boiler stack', type: 'Boiler exhaust', medium: 'gas', tempC: 190, powerKW: 1500, flow: '≈ 34,000 Nm³/h', hoursPerDay: 24, daysPerYear: 340, pattern: 'continuous', seasonal: 'low', existingRecovery: 'Economiser installed', reuse: 'partial', contaminant: 'corrosive', safetyNotes: 'Fuel-oil firing — SOx; acid dew point ≈ 140 °C', createdAt: '2026-06-11T08:00:00Z' },
      { id: 's-nf-sinter', facilityId: 'f-northfield', label: 'Sinter cooler exhaust (reported)', type: 'Sinter plant exhaust', medium: 'gas', tempC: 350, powerKW: null, flow: '', hoursPerDay: null, daysPerYear: null, pattern: 'intermittent', seasonal: 'medium', existingRecovery: 'Unknown', reuse: 'no', contaminant: 'dust', safetyNotes: '', createdAt: '2026-10-29T08:00:00Z' },
    ],
    demands: [
      { id: 'd-sunrise', facilityId: 'f-sunrise', process: 'Cooking, pasteurisation & CIP (thermal-oil / pressurised hot water)', category: 'Food processing', tempC: 150, powerKW: 2800, hoursPerDay: 20, daysPerYear: 330, currentMethod: 'Natural-gas fired steam boiler', fuel: 'natural_gas', annualSpendINR: 78000000, consistency: 'moderate', seasonal: 'Peak during mango season (Apr–Jul)', hazardousArea: false, notes: 'Food contact — indirect heat exchange only', createdAt: '2026-08-10T09:00:00Z' },
      { id: 'd-loomcraft', facilityId: 'f-loomcraft', process: 'Dyeing & washing hot water', category: 'Textile manufacturing', tempC: 95, powerKW: 4600, hoursPerDay: 16, daysPerYear: 340, currentMethod: 'Coal-fired thermic fluid heater', fuel: 'coal', annualSpendINR: 41000000, consistency: 'flexible', seasonal: 'Stable', hazardousArea: false, notes: 'Has hot-water storage tanks (≈ 300 m³)', createdAt: '2026-08-14T09:00:00Z' },
      { id: 'd-coastline', facilityId: 'f-coastline', process: 'Reactor feed preheating', category: 'Chemical processing', tempC: 340, powerKW: 12000, hoursPerDay: 24, daysPerYear: 365, currentMethod: 'Fuel-oil fired heater', fuel: 'fuel_oil', annualSpendINR: null, consistency: 'strict', seasonal: 'Stable', hazardousArea: true, notes: 'Any interface inside classified hazardous zone', createdAt: '2026-06-11T09:00:00Z' },
      { id: 'd-riverbend', facilityId: 'f-riverbend', process: 'Paper-machine dryer steam', category: 'Paper mills', tempC: 160, powerKW: 5000, hoursPerDay: 24, daysPerYear: 350, currentMethod: 'Coal-fired boiler', fuel: 'coal', annualSpendINR: 112000000, consistency: 'moderate', seasonal: 'Stable', hazardousArea: false, notes: '', createdAt: '2026-05-20T09:00:00Z' },
      { id: 'd-meadow', facilityId: 'f-meadow', process: 'Pasteurisation & CIP hot water', category: 'Food processing', tempC: 85, powerKW: null, hoursPerDay: 18, daysPerYear: 365, currentMethod: 'LPG boiler', fuel: 'lpg', annualSpendINR: null, consistency: 'moderate', seasonal: 'Higher in winter flush season', hazardousArea: false, notes: 'Registration incomplete — thermal load not provided', createdAt: '2026-10-21T09:00:00Z' },
      { id: 'd-helix', facilityId: 'f-helix', process: 'Process water & HVAC reheat', category: 'Water heating', tempC: 80, powerKW: 900, hoursPerDay: 24, daysPerYear: 360, currentMethod: 'Natural-gas hot-water generator', fuel: 'natural_gas', annualSpendINR: 26000000, consistency: 'strict', seasonal: 'Higher in monsoon (dehumidification)', hazardousArea: false, notes: 'GMP: requires validated supply continuity', createdAt: '2026-09-02T09:00:00Z' },
      { id: 'd-hospital', facilityId: 'f-hospital', process: 'Hot water, sterilisation & absorption cooling', category: 'Hospitals & healthcare', tempC: 95, powerKW: 1400, hoursPerDay: 24, daysPerYear: 365, currentMethod: 'Electric water heaters + electric chillers', fuel: 'electricity', annualSpendINR: 62000000, consistency: 'strict', seasonal: 'Cooling load peaks Apr–Jun', hazardousArea: false, notes: 'Single-effect vapour-absorption chiller needs ≈ 90 °C hot water', createdAt: '2026-10-05T09:00:00Z' },
      { id: 'd-township', facilityId: 'f-township', process: 'Central domestic hot water', category: 'Buildings — hot water', tempC: 65, powerKW: 900, hoursPerDay: 18, daysPerYear: 365, currentMethod: 'Electric geysers / heat-pump plant', fuel: 'electricity', annualSpendINR: 38000000, consistency: 'flexible', seasonal: 'Higher in winter', hazardousArea: false, notes: 'Has 120 m³ hot-water storage', createdAt: '2026-10-12T09:00:00Z' },
      { id: 'd-granite', facilityId: 'f-granite', process: 'Coal mill drying air top-up', category: 'Industrial drying', tempC: 180, powerKW: 1200, hoursPerDay: 24, daysPerYear: 330, currentMethod: 'Hot-gas generator (coal)', fuel: 'coal', annualSpendINR: 21000000, consistency: 'flexible', seasonal: 'Higher in monsoon (wet coal)', hazardousArea: false, notes: '', createdAt: '2026-07-18T09:00:00Z' },
    ],
    clusters: [
      { id: 'c-metals', name: 'Varuna Junction Metals Cluster', x: 19, y: 19, r: 4.5, dominant: 'Steel & metals', facilityCount: 14, source: OSM_SOURCE, updated: '2026-10-28', confidence: 'high', verification: 'verified', discovered: '2026-07-01' },
      { id: 'c-agro', name: 'East Varuna Agro-Processing Park', x: 27, y: 24, r: 3.6, dominant: 'Food & dairy', facilityCount: 11, source: OSM_SOURCE, updated: '2026-10-28', confidence: 'high', verification: 'verified', discovered: '2026-07-01' },
      { id: 'c-textile', name: 'North Gate Textile Estate', x: 12.5, y: 30, r: 3.4, dominant: 'Textiles', facilityCount: 17, source: OSM_SOURCE, updated: '2026-10-28', confidence: 'medium', verification: 'self-reported', discovered: '2026-07-04' },
      { id: 'c-riverside', name: 'Riverside Cement–Paper Belt', x: 43, y: 31, r: 5.5, dominant: 'Cement & paper', facilityCount: 8, source: OSM_SOURCE, updated: '2026-10-21', confidence: 'medium', verification: 'verified', discovered: '2026-07-04' },
      { id: 'c-brick', name: 'South-East Brick Kiln Belt', x: 52, y: 8, r: 5, dominant: 'Brick kilns (unregistered)', facilityCount: 23, source: OSM_SOURCE, updated: '2026-11-03', confidence: 'low', verification: 'unverified', discovered: '2026-11-03' },
      { id: 'c-foundry', name: 'South-West Foundry Zone', x: 8.5, y: 8.5, r: 3.2, dominant: 'Foundries & alloys', facilityCount: 6, source: OSM_SOURCE, updated: '2026-10-29', confidence: 'medium', verification: 'unverified', discovered: '2026-10-29' },
    ],
    hotspots: [
      { id: 'h-01', name: 'Metals Cluster — mill stack area', x: 20.4, y: 20.5, anomalyK: 9.8, observed: '2026-11-02', source: SIM_SOURCE, confidence: 'high', status: 'matched', linkedFacilityId: 'f-ironvale', clusterId: 'c-metals', notes: 'Coincides with registered facility Ironvale Steel Works.' },
      { id: 'h-02', name: 'Riverside clinker line', x: 40.3, y: 27.6, anomalyK: 7.1, observed: '2026-11-02', source: SIM_SOURCE, confidence: 'high', status: 'matched', linkedFacilityId: 'f-granite', clusterId: 'c-riverside', notes: 'Coincides with registered facility Granite Ridge Cement.' },
      { id: 'h-03', name: 'Old Port chemical zone', x: 17.3, y: 15.7, anomalyK: 4.2, observed: '2026-10-17', source: SIM_SOURCE, confidence: 'medium', status: 'matched', linkedFacilityId: 'f-coastline', clusterId: 'c-metals', notes: 'Partly cloud-affected scene; anomaly weaker than expected.' },
      { id: 'h-04', name: 'South-West foundry rooftops', x: 8.3, y: 8.2, anomalyK: 8.4, observed: '2026-10-17', source: SIM_SOURCE, confidence: 'high', status: 'investigating', linkedFacilityId: 'f-northfield', clusterId: 'c-foundry', notes: 'Facility invited and partially registered (Northfield Alloys). Awaiting measured data.' },
      { id: 'h-05', name: 'Brick kiln belt — eastern row', x: 53.5, y: 9.5, anomalyK: 6.3, observed: '2026-11-02', source: SIM_SOURCE, confidence: 'medium', status: 'unverified', linkedFacilityId: null, clusterId: 'c-brick', notes: 'Multiple small kiln-like footprints. Seasonal operation likely.' },
      { id: 'h-06', name: 'Brick kiln belt — southern row', x: 50.2, y: 5.8, anomalyK: 5.1, observed: '2026-11-02', source: SIM_SOURCE, confidence: 'low', status: 'unverified', linkedFacilityId: null, clusterId: 'c-brick', notes: 'Low confidence — small footprint relative to ~100 m pixel.' },
      { id: 'h-07', name: 'Sector 11 sheds (possible forge)', x: 31, y: 9, anomalyK: 3.6, observed: '2026-10-17', source: SIM_SOURCE, confidence: 'medium', status: 'investigating', linkedFacilityId: null, clusterId: null, notes: 'Analyst requested ground check through local industries association.' },
      { id: 'h-08', name: 'Highway logistics yard', x: 44, y: 18, anomalyK: 3.1, observed: '2026-10-01', source: SIM_SOURCE, confidence: 'low', status: 'dismissed', linkedFacilityId: null, clusterId: null, notes: 'Dismissed: likely dark asphalt and parked trucks (solar heating), not process heat.' },
    ],
    connections: [
      { id: 'cn-1', fromUserId: 'u-meadow-ext', fromFacilityId: 'f-meadow', toFacilityId: 'f-ironvale', sourceId: 's-iv-cw', demandId: 'd-meadow', score: null, message: 'We saw your cooling-water listing. Could low-grade heat pre-heat our CIP water? Our load data is still being compiled.', status: 'pending', createdAt: '2026-11-12T07:40:00Z', conversationId: null },
      { id: 'cn-2', fromUserId: 'u-arjun', fromFacilityId: 'f-ironvale', toFacilityId: 'f-loomcraft', sourceId: 's-iv-reheat', demandId: 'd-loomcraft', score: 84, message: 'Our reheating-furnace exhaust looks compatible with your dyeing hot-water demand. Open to an exploratory call?', status: 'accepted', createdAt: '2026-10-30T09:15:00Z', conversationId: 'cv-1' },
      { id: 'cn-3', fromUserId: 'u-rahul', fromFacilityId: 'f-granite', toFacilityId: 'f-riverbend', sourceId: 's-gr-kiln', demandId: 'd-riverbend', score: 71, message: 'Following up on the exchange we discussed at the cluster meeting.', status: 'accepted', createdAt: '2025-11-02T09:15:00Z', conversationId: 'cv-2' },
    ],
    conversations: [
      { id: 'cv-1', facilityIds: ['f-ironvale', 'f-loomcraft'], subject: 'Reheating exhaust → dyeing hot water', status: 'technical-review', updatedAt: '2026-11-11T12:10:00Z', unreadFor: ['f-ironvale'] },
      { id: 'cv-2', facilityIds: ['f-granite', 'f-riverbend'], subject: 'Kiln exhaust → dryer steam pre-heat', status: 'completed', updatedAt: '2026-06-30T10:00:00Z', unreadFor: [] },
      { id: 'cv-3', facilityIds: ['f-coastline', 'f-loomcraft'], subject: 'Boiler stack economiser loop', status: 'completed', updatedAt: '2025-12-15T10:00:00Z', unreadFor: [] },
    ],
    messages: [
      { id: 'm-1', conversationId: 'cv-1', senderFacilityId: null, kind: 'system', text: 'Connection accepted. Match score at time of request: 84/100 (simulated demo result).', createdAt: '2026-10-31T08:00:00Z' },
      { id: 'm-2', conversationId: 'cv-1', senderFacilityId: 'f-loomcraft', kind: 'text', text: 'Thanks Arjun. Our dyeing line runs two shifts, 6 days a week. We have about 300 m³ of hot-water storage, so we can tolerate short interruptions.', createdAt: '2026-10-31T09:20:00Z' },
      { id: 'm-3', conversationId: 'cv-1', senderFacilityId: 'f-ironvale', kind: 'info-request', text: 'Requested additional technical information', payload: { items: ['Hourly hot-water load profile (1 typical week)', 'Return-water temperature', 'Plot plan with possible pipe-entry point'] }, createdAt: '2026-11-03T11:00:00Z' },
      { id: 'm-4', conversationId: 'cv-1', senderFacilityId: 'f-loomcraft', kind: 'text', text: 'Load profile attached in our shared drive. Return water is around 55 °C. Our engineering team suggests the pipe route along the canal road (≈ 14 km).', createdAt: '2026-11-11T12:10:00Z' },
      { id: 'm-5', conversationId: 'cv-2', senderFacilityId: 'f-riverbend', kind: 'text', text: 'Commissioning complete. Measurement & verification for the first quarter matches the design within 6 %.', createdAt: '2026-06-30T10:00:00Z' },
      { id: 'm-6', conversationId: 'cv-3', senderFacilityId: 'f-loomcraft', kind: 'text', text: 'Economiser loop has been running for a full season — thanks for the cooperation.', createdAt: '2025-12-15T10:00:00Z' },
    ],
    notifications: [
      { id: 'n-1', userId: 'u-arjun', kind: 'connection', title: 'New connection request', body: 'Meadow Valley Dairy wants to discuss your cooling-water source.', route: 'messages', createdAt: '2026-11-12T07:40:00Z', read: false },
      { id: 'n-0', userId: 'u-arjun', kind: 'connection', title: 'Employee join request', body: 'Sanjay Patra (sanjay@ironvale.demo) wants to join Ironvale Steel Works. Approve in Profile & Settings → Team.', route: 'settings', createdAt: '2026-11-13T10:20:00Z', read: false },
      { id: 'n-2', userId: 'u-arjun', kind: 'message', title: 'New message from Loomcraft Textiles', body: 'Return water is around 55 °C…', route: 'messages', createdAt: '2026-11-11T12:10:00Z', read: false },
      { id: 'n-3', userId: 'all', kind: 'hotspot', title: 'New industrial zone discovered', body: 'South-East Brick Kiln Belt flagged from simulated imagery (low confidence).', route: 'satellite', createdAt: '2026-11-03T06:30:00Z', read: false },
      { id: 'n-4', userId: 'u-arjun', kind: 'match', title: '3 potential matches for reheating exhaust', body: 'Top: Sunrise Agro Foods (simulated score). Run Smart Matching for details.', route: 'matching', createdAt: '2026-11-01T09:00:00Z', read: true },
      { id: 'n-5', userId: 'u-priya', kind: 'match', title: 'A heat source near you may match', body: 'A steel-plant exhaust stream ≈ 8 km away looks compatible (simulated).', route: 'matching', createdAt: '2026-11-08T09:00:00Z', read: false },
      { id: 'n-6', userId: 'u-rahul', kind: 'report', title: 'Collaboration marked completed', body: 'Granite Ridge ↔ Riverbend exchange verified (demo record). You can now leave a review.', route: 'reviews', createdAt: '2026-07-02T09:00:00Z', read: false },
      { id: 'n-8', userId: 'u-kavya', kind: 'hotspot', title: '2 hotspots awaiting investigation', body: 'Sector 11 sheds and South-West foundry rooftops.', route: 'satellite', createdAt: '2026-11-02T09:00:00Z', read: false },
    ],
    savedMatches: [],
    collaborations: [
      { id: 'col-1', supplierFacilityId: 'f-granite', consumerFacilityId: 'f-riverbend', title: 'Kiln exhaust → dryer steam pre-heat', status: 'completed', completedAt: '2026-06-30', heatMWhPerYear: 18400, verifiedBy: 'Demo M&V record (fictional third-party verifier)' },
      { id: 'col-2', supplierFacilityId: 'f-coastline', consumerFacilityId: 'f-loomcraft', title: 'Boiler stack economiser loop', status: 'completed', completedAt: '2025-12-15', heatMWhPerYear: 6100, verifiedBy: 'Demo M&V record (fictional third-party verifier)' },
      { id: 'col-3', supplierFacilityId: 'f-ironvale', consumerFacilityId: 'f-loomcraft', title: 'Reheating exhaust → dyeing hot water', status: 'active', completedAt: null, heatMWhPerYear: 0, verifiedBy: '' },
    ],
    reviews: [
      { id: 'r-1', collaborationId: 'col-1', authorFacilityId: 'f-riverbend', subjectFacilityId: 'f-granite', rating: 5, title: 'Reliable partner through commissioning', body: 'Shared measured gas data early and agreed a clear maintenance window protocol.', createdAt: '2026-07-05T09:00:00Z' },
      { id: 'r-2', collaborationId: 'col-1', authorFacilityId: 'f-granite', subjectFacilityId: 'f-riverbend', rating: 4, title: 'Good collaboration, slow approvals', body: 'Technical team was excellent; internal approvals took longer than planned.', createdAt: '2026-07-06T09:00:00Z' },
      { id: 'r-3', collaborationId: 'col-2', authorFacilityId: 'f-loomcraft', subjectFacilityId: 'f-coastline', rating: 4, title: 'Strong on safety documentation', body: 'Hazardous-area paperwork was thorough. Supply had two unplanned outages in the first month.', createdAt: '2025-12-20T09:00:00Z' },
    ],
    flags: [],
    invoices: [
      { id: 'i-1', number: 'HB-2026-0912', userId: 'u-arjun', date: '2026-09-01', description: 'Professional plan — September 2026', amountINR: 5899, status: 'paid', method: 'Demo card •••• 4242' },
      { id: 'i-2', number: 'HB-2026-1012', userId: 'u-arjun', date: '2026-10-01', description: 'Professional plan — October 2026', amountINR: 5899, status: 'paid', method: 'Demo card •••• 4242' },
      { id: 'i-3', number: 'HB-2026-1112', userId: 'u-arjun', date: '2026-11-01', description: 'Professional plan — November 2026', amountINR: 5899, status: 'paid', method: 'Demo card •••• 4242' },
      { id: 'i-4', number: 'HB-2026-1013', userId: 'u-rahul', date: '2026-10-01', description: 'Enterprise plan — Q4 2026', amountINR: 147500, status: 'paid', method: 'Demo bank transfer' },
      { id: 'i-5', number: 'HB-2026-1102', userId: 'u-rahul', date: '2026-11-05', description: 'Premium feasibility report — Riverbend phase 2', amountINR: 17700, status: 'due', method: '—' },
      { id: 'i-6', number: 'HB-2026-0410', userId: 'u-kavya', date: '2026-04-10', description: 'Professional plan — annual', amountINR: 58999, status: 'paid', method: 'Demo UPI' },
    ],
    subscriptions: [
      { userId: 'u-arjun', plan: 'professional', cycle: 'monthly', status: 'active', renewsOn: '2026-12-01', addOns: [] },
      { userId: 'u-priya', plan: 'free', cycle: 'monthly', status: 'active', renewsOn: null, addOns: [] },
      { userId: 'u-rahul', plan: 'enterprise', cycle: 'annual', status: 'active', renewsOn: '2027-01-01', addOns: ['Project facilitation'] },
      { userId: 'u-kavya', plan: 'professional', cycle: 'annual', status: 'active', renewsOn: '2027-04-10', addOns: [] },
    ],
    reports: [],
    outages: seedOutages(),
    maintenance: seedMaintenance(),
    registrations: seedRegistrations(),
  };
  seed.facilities = seed.facilities.map((f) => { const p = pollutionFor(f.id); const g = p ? { ...f, pollution: p } : f; return g.org && DOCS[f.id] ? { ...g, org: { ...g.org, pollutionDoc: DOCS[f.id] } } : g; });
  seed.sources = seed.sources.map((x) => ({ ...x, ...(SRC_ENG[x.id] ?? {}) }));
  seed.demands = seed.demands.map((x) => ({ ...x, ...(DEM_ENG[x.id] ?? {}) }));
  return seed;
}
