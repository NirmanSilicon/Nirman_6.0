// Common answers offered as drop-downs in the registration forms. "Other" is always available.
import type { Choice } from '../components/ui';

export const HOURS_PER_DAY: Choice[] = [
  { value: '24', label: '24 h — round the clock' }, { value: '20', label: '20 h' }, { value: '16', label: '16 h — two shifts' },
  { value: '12', label: '12 h' }, { value: '8', label: '8 h — one shift' },
];
export const DAYS_PER_YEAR: Choice[] = [
  { value: '365', label: '365 — every day' }, { value: '350', label: '350 — short annual shutdown' }, { value: '330', label: '330 — continuous plant' },
  { value: '300', label: '300 — six-day week' }, { value: '250', label: '250 — five-day week' }, { value: '180', label: '180 — seasonal / campaign' },
];
export const AVAILABILITY_PCT: Choice[] = [
  { value: '99', label: '99 % — almost always there' }, { value: '95', label: '95 %' }, { value: '90', label: '90 %' }, { value: '80', label: '80 %' }, { value: '70', label: '70 % — frequent gaps' },
];
export const EXISTING_RECOVERY = ['None', 'Recuperator', 'Economiser', 'Regenerator', 'Waste-heat boiler', 'Air pre-heater', 'Heat pump', 'Organic Rankine cycle (ORC)'];
export const GAS_COMPOSITION: Choice[] = [
  { value: 'N₂ 71 %, H₂O 17 %, CO₂ 9 %, O₂ 3 % (furnace flue gas)', label: 'Furnace flue gas — N₂ 71 %, H₂O 17 %, CO₂ 9 %, O₂ 3 %' },
  { value: 'N₂ 72 %, H₂O 18 %, CO₂ 9 %, O₂ 1 % (natural-gas boiler flue)', label: 'Natural-gas boiler flue — N₂ 72 %, H₂O 18 %, CO₂ 9 %, O₂ 1 %' },
  { value: 'N₂ 75 %, CO₂ 13 %, H₂O 7 %, O₂ 5 %, SO₂ trace (coal-fired flue)', label: 'Coal-fired flue — N₂ 75 %, CO₂ 13 %, H₂O 7 %, O₂ 5 %, SO₂ trace' },
  { value: 'N₂ 74 %, CO₂ 20 %, O₂ 6 % (cement kiln / clinker cooler)', label: 'Cement kiln / cooler — N₂ 74 %, CO₂ 20 %, O₂ 6 %' },
  { value: 'Dry air (hot air exhaust)', label: 'Hot air exhaust — dry air' },
];
export const STEAM_PRESSURE: Choice[] = ['3', '5', '8', '10', '15', '20'].map((v) => ({ value: v, label: `${v} bar g` }));
export const DISPOSAL_COST: Choice[] = [
  { value: '0', label: '₹0 — vented to air, no cost' }, { value: '150', label: '₹150 / MWh — fans only' }, { value: '300', label: '₹300 / MWh — cooling tower' }, { value: '500', label: '₹500 / MWh — tower + water treatment' },
];
export const PROCESSES = ['Pasteurisation hot water', 'Process steam', 'Boiler feed-water pre-heating', 'Drying / dehydration', 'Washing & CIP cleaning', 'Sterilisation / autoclaves', 'Space heating', 'Domestic hot water', 'Dyeing & finishing baths', 'Distillation / evaporation', 'Absorption cooling'];
export const HEATING_METHODS = ['Coal-fired steam boiler', 'Natural-gas steam boiler', 'Furnace-oil boiler', 'Diesel boiler', 'LPG / PNG burner', 'Biomass / husk boiler', 'Electric heater / geyser', 'Thermic-fluid heater', 'Heat pump'];
export const SEASONAL_NEEDS = ['Steady all year', 'Peak in winter', 'Peak in summer', 'Monsoon dip', 'Harvest / campaign season only', 'Higher on weekdays'];
export const BOILER_EFF: Choice[] = ['65', '70', '75', '80', '85', '90'].map((v) => ({ value: v, label: `${v} %` }));
export const RETURN_TEMP: Choice[] = ['40', '50', '60', '70', '80'].map((v) => ({ value: v, label: `${v} °C` }));
export const DESIGNATIONS = ['Head of Utilities', 'Energy Manager', 'Plant Head / Works Manager', 'Managing Director', 'Director (Operations)', 'Chief Engineer', 'Sustainability / ESG Lead', 'Facility Manager', 'Energy Engineer', 'Maintenance Engineer'];
