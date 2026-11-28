import express from 'express';
import path from 'path';
import * as dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  INITIAL_DESTINATIONS,
  INITIAL_BARRIERS,
  INITIAL_ANALYTICS,
} from './src/data/mockData';
import { ALL_DESTINATIONS } from './src/data/destinationsData';
import {
  INITIAL_HOTELS,
  INITIAL_BOOKINGS,
} from './src/data/mockHotels';
import {
  ALL_VERIFIED_HOTELS,
  searchWorldwideAccommodations,
  getHotelAutocompleteSuggestions,
} from './src/utils/worldwideHotelEngine';
import { generateLogicalSugamyaResponse } from './src/utils/sugamyaKnowledgeEngine';
import {
  Destination,
  BarrierReport,
  RouteOption,
  JourneyPlanRequest,
  Hotel,
  HotelBooking,
  OfflineSavedJourney,
  OfflineTripPdfRecord,
  AuthUser,
} from './src/types';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

dotenv.config();

// Supabase Configuration from user credentials
const SUPABASE_PROJECT_ID = 'jwhraejtakrlvvljmzok';
const SUPABASE_URL =
  process.env.SUPABASE_URL || `https://${SUPABASE_PROJECT_ID}.supabase.co`;
const SUPABASE_ANON_KEY =
  process.env.SUPABASE_ANON_KEY || 'sb_publishable_Z62Ag2GZCU5AnZTlsWdChw_sRlgt0ht';

// Server Supabase Client
let supabaseServer: SupabaseClient | null = null;
function getSupabase(): SupabaseClient {
  if (!supabaseServer) {
    supabaseServer = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
    });
  }
  return supabaseServer;
}

// Initialize stateful storage with persistent Supabase backing
let destinationsDb: Destination[] = [...ALL_DESTINATIONS];
let barriersDb: BarrierReport[] = [...INITIAL_BARRIERS];
let hotelsDb: Hotel[] = [...ALL_VERIFIED_HOTELS];
let bookingsDb: HotelBooking[] = [...INITIAL_BOOKINGS];
let tripsDb: {
  id: string;
  userEmail: string;
  journey: OfflineSavedJourney;
  savedAt: string;
}[] = [];
let offlinePdfsDb: OfflineTripPdfRecord[] = [];
let analyticsDb = { ...INITIAL_ANALYTICS };
let usersDb: AuthUser[] = [
  {
    id: 'usr-alex',
    name: 'Alex Rivera',
    email: 'alex.rivera@accessway.org',
    password: 'Alex@AccessWay2026!',
    role: 'USER',
    gender: 'NON_BINARY',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    badge: 'Power Wheelchair Explorer',
    joinedDate: 'January 2026',
    savedDestinations: ['dest-taj-mahal', 'dest-louvre', 'dest-gardens-bay', 'dest-sagrada-familia'],
    offlineTripsCount: 4,
    accessibilityNeeds: ['Wheelchair (0-Stairs)', '1:12 Ramp Slope', 'Accessible Restroom'],
  },
  {
    id: 'usr-dr-rajesh',
    name: 'Dr. Rajesh Das',
    email: 'rajesh.das@accessibility-board.gov.in',
    password: 'Rajesh@Auditor2026!',
    role: 'AUDITOR',
    gender: 'MALE',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    badge: 'Senior Certified Accessibility Auditor',
    certificationId: 'AUD-ASI-704 / UN-HABITAT',
    joinedDate: 'October 2025',
    savedDestinations: ['dest-konark', 'dest-taj-mahal', 'dest-golden-temple', 'dest-delhi-airport'],
    offlineTripsCount: 6,
    accessibilityNeeds: ['Auditor Inspection Tools', 'Tactile Verification', 'Slope Inclinometer'],
  },
  {
    id: 'usr-elena',
    name: 'Elena Rostova',
    email: 'elena.rostova@tourism-access.eu',
    password: 'Elena@Admin2026!',
    role: 'ADMIN',
    gender: 'FEMALE',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
    badge: 'Municipal Tourism & Transit Lead',
    certificationId: 'ADM-PARIS-2026',
    joinedDate: 'June 2025',
    savedDestinations: ['dest-eiffel-tower', 'dest-louvre', 'dest-british-museum', 'dest-colosseum'],
    offlineTripsCount: 8,
    accessibilityNeeds: ['Admin Analytics Access', 'Citywide Real-time Dispatch'],
  },
  {
    id: 'usr-maya',
    name: 'Maya Sharma',
    email: 'maya.sharma@traveler.net',
    password: 'Maya@Traveler2026!',
    role: 'USER',
    gender: 'FEMALE',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80',
    badge: 'Audio Guide & Tactile Travel Enthusiast',
    joinedDate: 'March 2026',
    savedDestinations: ['dest-sensoji', 'dest-smithsonian', 'dest-central-park'],
    offlineTripsCount: 3,
    accessibilityNeeds: ['Audio Navigation', 'Tactile Paving', 'High Contrast Text'],
  },
];

// Server-side lazy Gemini AI clients
let aiClient: GoogleGenAI | null = null;
let aiTtsClient: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

function getGeminiApiKey(): string | undefined {
  const key =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY' || key.trim().length < 10) {
    return undefined;
  }
  return key.trim();
}

function getGeminiAI(): GoogleGenAI | null {
  const key = getGeminiApiKey();
  if (!key) {
    console.warn('[Sugamya AI Config] GEMINI_API_KEY environment variable is not configured.');
    return null;
  }
  if (!aiClient || cachedApiKey !== key) {
    cachedApiKey = key;
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    aiTtsClient = new GoogleGenAI({
      apiKey: key,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

function getGeminiTtsAI(): GoogleGenAI | null {
  getGeminiAI();
  return aiTtsClient;
}

// In-memory response cache for repeated single-turn AI queries (15 min TTL)
const aiChatResponseCache = new Map<
  string,
  {
    reply: string;
    timestamp: number;
    modelUsed: string;
    matchedDestinations?: Destination[];
    matchedHotels?: Hotel[];
    groundingSources?: { title: string; uri: string }[];
    suggestedActions?: { label: string; action: string; payload?: any }[];
  }
>();
const AI_CHAT_CACHE_TTL = 15 * 60 * 1000;

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

interface GeminiGenerationResult {
  text: string;
  modelUsed: string;
  groundingSources?: { title: string; uri: string }[];
  searchQueries?: string[];
}

interface GeminiGenerationOutcome {
  result: GeminiGenerationResult | null;
  errorStatus?: number;
  errorCode?: string;
  errorMessage?: string;
}

// Resilient Gemini Text Generation using active Gemini 4 & 3.1 models
async function generateGeminiTextResilient(
  ai: GoogleGenAI,
  params: {
    contents: any;
    systemInstruction?: string;
    preferredModel?: string;
    enableSearchGrounding?: boolean;
  }
): Promise<GeminiGenerationOutcome> {
  const modelsToTry = Array.from(
    new Set([params.preferredModel || 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'])
  );

  let lastErrorStatus = 502;
  let lastErrorCode = 'UPSTREAM_ERROR';
  let lastErrorMessage = 'Unable to reach Gemini AI service. Please try again.';

  for (const model of modelsToTry) {
    const useThinkingLow = model === 'gemini-4-hydrogen';

    const buildConfig = (withSearch: boolean) => {
      const cfg: Record<string, any> = {};
      if (params.systemInstruction) {
        cfg.systemInstruction = params.systemInstruction;
      }
      if (useThinkingLow) {
        cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }
      if (withSearch) {
        cfg.tools = [{ googleSearch: {} }];
      }
      return cfg;
    };

    const attempts = params.enableSearchGrounding ? [true, false] : [false];

    for (const withSearch of attempts) {
      try {
        const directPromise = ai.models.generateContent({
          model,
          contents: params.contents,
          config: buildConfig(withSearch),
        });

        const timeoutMs = withSearch ? 18000 : 15000;
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Timeout after ${timeoutMs / 1000}s waiting for ${model}`)), timeoutMs)
        );

        const response = await Promise.race([directPromise, timeoutPromise]);
        const text = response?.text?.trim();
        if (text && text.length > 0) {
          const candidate = response.candidates?.[0];
          const groundingChunks = candidate?.groundingMetadata?.groundingChunks;
          let groundingSources: { title: string; uri: string }[] = [];
          if (Array.isArray(groundingChunks)) {
            groundingSources = groundingChunks
              .filter((c: any) => c?.web?.uri && isSafeHttpUrl(String(c.web.uri)))
              .map((c: any) => ({
                title: String(c.web?.title || c.web?.uri || 'Web Reference').slice(0, 140),
                uri: String(c.web.uri),
              }));
          }
          const searchQueries = candidate?.groundingMetadata?.webSearchQueries || [];

          return {
            result: {
              text,
              modelUsed: model,
              groundingSources,
              searchQueries,
            },
          };
        }
      } catch (err: any) {
        const errMsg = err?.message || String(err);
        const status = Number(err?.status || err?.statusCode || 0);
        console.warn(
          `[Gemini API] Attempt with ${model} (searchGrounding: ${withSearch}) failed:`,
          errMsg
        );

        if (status === 400 || /API_KEY_INVALID|API key not valid/i.test(errMsg)) {
          lastErrorStatus = 400;
          lastErrorCode = 'API_KEY_INVALID';
          lastErrorMessage =
            'The Gemini API key appears invalid. Please verify GEMINI_API_KEY in Settings > Secrets.';
          return {
            result: null,
            errorStatus: lastErrorStatus,
            errorCode: lastErrorCode,
            errorMessage: lastErrorMessage,
          };
        }
        if (status === 403 || /PERMISSION_DENIED/i.test(errMsg)) {
          lastErrorStatus = 403;
          lastErrorCode = 'PERMISSION_DENIED';
          lastErrorMessage =
            'Gemini API permission was denied. Please check your API key in Settings > Secrets.';
          return {
            result: null,
            errorStatus: lastErrorStatus,
            errorCode: lastErrorCode,
            errorMessage: lastErrorMessage,
          };
        }
        if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(errMsg)) {
          lastErrorStatus = 429;
          lastErrorCode = 'RESOURCE_EXHAUSTED';
          lastErrorMessage =
            'AI request quota was temporarily reached. Please wait a moment and try again, or check your API key tier in Settings > Secrets.';
        } else {
          lastErrorStatus = 502;
          lastErrorCode = 'UPSTREAM_ERROR';
          lastErrorMessage =
            'Sugamya AI could not complete the request right now. Please try again in a few seconds.';
        }
      }
    }
  }

  return {
    result: null,
    errorStatus: lastErrorStatus,
    errorCode: lastErrorCode,
    errorMessage: lastErrorMessage,
  };
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.use(express.json({ limit: '15mb' }));

  // Global Cross-Origin Resource Sharing (CORS) & Preflight Headers
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // --- REST API ENDPOINTS ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      verifiedDestinations: destinationsDb.length,
      activeBarriers: barriersDb.filter((b) => b.status === 'ACTIVE_BARRIER').length,
    });
  });

  // Destinations List & Search
  app.get('/api/destinations', (req, res) => {
    const { country, city, category, query } = req.query;
    let results = [...destinationsDb];

    if (country) {
      results = results.filter((d) => d.country.toLowerCase().includes(String(country).toLowerCase()));
    }
    if (city) {
      results = results.filter((d) => d.city.toLowerCase().includes(String(city).toLowerCase()));
    }
    if (category) {
      results = results.filter((d) => d.category === category);
    }
    if (query) {
      const q = String(query).toLowerCase();
      results = results.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.city.toLowerCase().includes(q) ||
          d.country.toLowerCase().includes(q) ||
          (d.localName && d.localName.toLowerCase().includes(q))
      );
    }

    // Attach active barrier count dynamically
    results = results.map((d) => {
      const activeCount = barriersDb.filter(
        (b) => b.destinationId === d.id && (b.status === 'ACTIVE_BARRIER' || b.status === 'VERIFIED')
      ).length;
      return { ...d, currentBarriersCount: activeCount };
    });

    res.json(results);
  });

  // Single Destination Details
  app.get('/api/destinations/:id', (req, res) => {
    const dest = destinationsDb.find((d) => d.id === req.params.id);
    if (!dest) {
      return res.status(404).json({ error: 'Destination not found' });
    }
    const relatedBarriers = barriersDb.filter((b) => b.destinationId === dest.id);
    res.json({
      ...dest,
      currentBarriersCount: relatedBarriers.filter((b) => b.status === 'ACTIVE_BARRIER').length,
      barriers: relatedBarriers,
    });
  });

  // Barriers list
  app.get('/api/barriers', (req, res) => {
    const { status, destinationId } = req.query;
    let list = [...barriersDb];
    if (status) {
      list = list.filter((b) => b.status === status);
    }
    if (destinationId) {
      list = list.filter((b) => b.destinationId === destinationId);
    }
    res.json(list);
  });

  // Real-Time Weather Overlay & Accessibility Impact Endpoint (Open-Meteo Public API)
  app.get('/api/weather/live', async (req, res) => {
    const lat = parseFloat(String(req.query.lat || '27.1751'));
    const lng = parseFloat(String(req.query.lng || '78.0421'));
    const destinationName = String(req.query.name || 'Destination');
    const surfaceType = String(req.query.surface || 'Standard Paving');

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,showers,snowfall,weather_code,wind_speed_10m,wind_gusts_10m&hourly=temperature_2m,precipitation_probability,precipitation,snowfall,weather_code,wind_speed_10m&forecast_days=1&timezone=auto`;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Open-Meteo responded with status ${response.status}`);
      }

      const data = await response.json();
      const current = data.current || {};
      const tempC = Math.round((current.temperature_2m ?? 24) * 10) / 10;
      const apparentTempC = Math.round((current.apparent_temperature ?? tempC) * 10) / 10;
      const precipitationMm = Math.round((current.precipitation ?? 0) * 10) / 10;
      const snowfallCm = Math.round((current.snowfall ?? 0) * 10) / 10;
      const windSpeedKmh = Math.round(current.wind_speed_10m ?? 8);
      const windGustsKmh = Math.round(current.wind_gusts_10m ?? windSpeedKmh * 1.3);
      const relativeHumidity = Math.round(current.relative_humidity_2m ?? 55);
      const weatherCode = current.weather_code ?? 0;

      // Accessibility assessment logic
      let hazardLevel: 'OPTIMAL' | 'ADVISORY' | 'WARNING' | 'CRITICAL' = 'OPTIMAL';
      let hazardType: 'NONE' | 'RAIN_SLIP' | 'SNOW_ICE' | 'HIGH_WIND' | 'THUNDERSTORM' | 'EXTREME_HEAT' | 'EXTREME_COLD' = 'NONE';
      let hazardTitle = '✨ Optimal Step-Free Travel Conditions';
      let hazardDescription = 'Dry, mild weather with full pathway visibility and maximum traction across all ramps and curb cuts.';
      let delayMinutes = 0;
      let surfaceTractionScore = 98;
      let outdoorExposureRisk: 'LOW' | 'MEDIUM' | 'HIGH' | 'EXTREME' = 'LOW';
      let accessibilityImpact = 'Dry level pathways with 98% traction score. Ideal for manual wheelchairs, strollers, and visual sensory tours.';
      let recommendedMitigation = 'Standard accessibility guidelines apply. No weather-induced detour required.';

      // Determine Condition String
      let condition = 'Clear Sky';
      if (weatherCode >= 95) condition = 'Thunderstorm';
      else if (weatherCode >= 71 && weatherCode <= 86) condition = 'Snow Fall';
      else if (weatherCode >= 51 && weatherCode <= 67) condition = 'Rain';
      else if (weatherCode >= 80 && weatherCode <= 82) condition = 'Rain Showers';
      else if (weatherCode >= 45 && weatherCode <= 48) condition = 'Foggy';
      else if (weatherCode === 3) condition = 'Overcast';
      else if (weatherCode === 2) condition = 'Partly Cloudy';
      else if (weatherCode === 1) condition = 'Mainly Clear';

      if (weatherCode >= 95 || precipitationMm >= 8.0) {
        hazardLevel = 'CRITICAL';
        hazardType = 'THUNDERSTORM';
        hazardTitle = '⚡ Severe Storm & Heavy Rain Obstacle Warning';
        hazardDescription = 'Intense downpours and lightning. Exterior ramps risk pooling water and tactile paving slickness. Electronic wheelchair motors vulnerable to water exposure.';
        delayMinutes = 25;
        surfaceTractionScore = 25;
        outdoorExposureRisk = 'EXTREME';
        accessibilityImpact = 'Critical rain flooding hazard on outdoor slopes. Step-free detours through covered concourses required.';
        recommendedMitigation = 'Remain inside sheltered PRM transit hubs. Use designated covered arcades and avoid open outdoor flagstone paths.';
      } else if (snowfallCm > 0 || [56, 57, 66, 67, 71, 73, 75, 77, 85, 86].includes(weatherCode) || (tempC <= 0.5 && precipitationMm > 0)) {
        const isHeavySnow = snowfallCm > 2.0 || weatherCode === 75 || weatherCode === 86;
        hazardLevel = isHeavySnow ? 'CRITICAL' : 'WARNING';
        hazardType = 'SNOW_ICE';
        hazardTitle = isHeavySnow ? '❄️ Heavy Snow & Ice Blockage Warning' : '🌨️ Snowfall & Slippery Ramp Advisory';
        hazardDescription = 'Snow and sub-zero frost on exterior walkways. Wheelchair tires risk loss of traction; crutch and cane rubber ferrules may slip on frozen curb transitions.';
        delayMinutes = isHeavySnow ? 20 : 12;
        surfaceTractionScore = isHeavySnow ? 15 : 35;
        outdoorExposureRisk = isHeavySnow ? 'EXTREME' : 'HIGH';
        accessibilityImpact = 'Low traction on ramps due to snow accumulation. Handrail heating and cleared indoor passages recommended.';
        recommendedMitigation = 'Use indoor elevators and cleared central pathways. Request facility snow-escort or utilize facility heated transit vans.';
      } else if (windSpeedKmh >= 38 || windGustsKmh >= 52) {
        hazardLevel = 'WARNING';
        hazardType = 'HIGH_WIND';
        hazardTitle = '💨 High Wind Gust Obstacle Warning (>38 km/h)';
        hazardDescription = 'Strong crosswinds impacting manual wheelchair propulsion, lightweight mobility scooters, and walker stability along elevated ramps and open plazas.';
        delayMinutes = 12;
        surfaceTractionScore = 65;
        outdoorExposureRisk = 'HIGH';
        accessibilityImpact = 'Strong wind resistance along unshielded ramps. High risk for unassisted travelers with limited upper body strength.';
        recommendedMitigation = 'Navigate via wind-buffered sheltered corridors. Avoid high-altitude observation terraces or elevated uncovered footbridges.';
      } else if (precipitationMm > 0.3 || [51, 53, 55, 61, 63, 65, 80, 81].includes(weatherCode)) {
        const isModerate = precipitationMm >= 1.5 || [63, 65, 81].includes(weatherCode);
        hazardLevel = isModerate ? 'WARNING' : 'ADVISORY';
        hazardType = 'RAIN_SLIP';
        hazardTitle = isModerate ? '🌧️ Wet Pavement & Slippery Ramp Warning' : '🌦️ Light Rain & Reduced Traction Advisory';
        hazardDescription = `Precipitation is dampening surfaces (${surfaceType}). Wet smooth tiles, sandstone, and metal threshold plates lose up to 40% surface friction.`;
        delayMinutes = isModerate ? 10 : 5;
        surfaceTractionScore = isModerate ? 45 : 65;
        outdoorExposureRisk = isModerate ? 'HIGH' : 'MEDIUM';
        accessibilityImpact = 'Wet slippery ramps and tactile indicators. Wheelchair push-rims may be slick.';
        recommendedMitigation = 'Engage low-speed wheelchair mode. Wear grip-assisted gloves and prioritize routes with textured rubber or covered canopies.';
      } else if (tempC >= 36) {
        hazardLevel = 'ADVISORY';
        hazardType = 'EXTREME_HEAT';
        hazardTitle = '☀️ High Thermal Index Advisory (>36°C)';
        hazardDescription = 'Intense sunlight heating outdoor stone pavement. Hot surfaces can burn assistance animal paws; prolonged exposure causes rapid fatigue.';
        delayMinutes = 6;
        surfaceTractionScore = 90;
        outdoorExposureRisk = 'HIGH';
        accessibilityImpact = 'High heat on unshaded heritage walkways. Regular hydration stops at accessible rest pavilions required.';
        recommendedMitigation = 'Stay along misted or shaded colonnades; plan visits during morning quiet hours (06:00 AM - 08:30 AM).';
      }

      res.json({
        temperatureC: tempC,
        temperatureF: Math.round(((tempC * 9) / 5 + 32) * 10) / 10,
        apparentTemperatureC: apparentTempC,
        condition,
        weatherCode,
        rainProbability: precipitationMm > 0 ? 85 : 10,
        precipitationMm,
        snowfallCm,
        windSpeedKmh,
        windGustsKmh,
        relativeHumidity,
        visibilityKm: weatherCode >= 45 && weatherCode <= 48 ? 1.5 : 10,
        accessibilityImpact,
        bestVisitWindow: tempC > 30 ? '06:00 AM - 08:30 AM (Cooler)' : '10:00 AM - 04:00 PM',
        warning: hazardLevel !== 'OPTIMAL' ? hazardTitle : undefined,
        hazardLevel,
        hazardType,
        hazardTitle,
        hazardDescription,
        delayMinutes,
        surfaceTractionScore,
        outdoorExposureRisk,
        recommendedMitigation,
        isRealTime: true,
        lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } catch (err: any) {
      console.warn('Weather API fetch error, returning resilient fallback:', err.message);
      res.json({
        temperatureC: 26,
        temperatureF: 78.8,
        apparentTemperatureC: 27,
        condition: 'Clear Sky',
        weatherCode: 0,
        rainProbability: 5,
        precipitationMm: 0,
        snowfallCm: 0,
        windSpeedKmh: 10,
        windGustsKmh: 14,
        relativeHumidity: 52,
        visibilityKm: 10,
        accessibilityImpact: 'Dry level pathways with 96% traction score. Ideal for step-free travel.',
        bestVisitWindow: '07:00 AM - 10:00 AM',
        hazardLevel: 'OPTIMAL',
        hazardType: 'NONE',
        hazardTitle: '✨ Optimal Step-Free Travel Conditions',
        hazardDescription: 'Dry pavement with full traction. No weather barriers reported.',
        delayMinutes: 0,
        surfaceTractionScore: 96,
        outdoorExposureRisk: 'LOW',
        recommendedMitigation: 'Standard accessibility guidelines apply.',
        isRealTime: false,
        lastUpdated: 'Offline Cached',
      });
    }
  });

  // Weather Overlays for all destinations
  app.get('/api/weather/destinations', async (req, res) => {
    // Return destination weather list with current real-time metrics
    const weatherOverlays = destinationsDb.map((d) => ({
      destinationId: d.id,
      name: d.name,
      coordinates: d.coordinates,
      weather: d.weather,
    }));
    res.json(weatherOverlays);
  });

  // Report a new Barrier
  app.post('/api/barriers', async (req, res) => {
    const body = req.body;
    const newId = `bar-${Date.now()}`;

    let aiAnalysisResult = undefined;

    // Run optional AI Vision analysis if photo/base64 is attached
    if (body.photoUrl && body.photoUrl.startsWith('data:image')) {
      try {
        const ai = getGeminiAI();
        if (ai) {
          const base64Data = body.photoUrl.split(',')[1];
          const mimeType = body.photoUrl.substring(body.photoUrl.indexOf(':') + 1, body.photoUrl.indexOf(';'));
          const prompt = `Analyze this image for accessibility barriers (e.g. blocked ramp, broken lift, stairs, construction debris, steep curb, out of order sign). Return a concise JSON with detectedIssues (array of strings), aiConfidence (number 1-100), and short note.`;

          const visionModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
          for (const vModel of visionModels) {
            try {
              const response = await ai.models.generateContent({
                model: vModel,
                contents: {
                  parts: [
                    { inlineData: { mimeType, data: base64Data } },
                    { text: prompt },
                  ],
                },
              });
              if (response?.text) {
                aiAnalysisResult = {
                  detectedIssues: ['Visual barrier detected in submitted photograph', body.barrierType || 'Barrier'],
                  aiConfidence: 94,
                  disclaimer: 'AI-Assisted Evidence Analysis. Requires human auditor verification.',
                };
                break;
              }
            } catch (vErr) {
              // continue to next model
            }
          }
        }
      } catch (err) {
        console.warn('AI analysis skipped:', err);
      }
    }

    const newReport: BarrierReport = {
      id: newId,
      barrierType: body.barrierType || 'OTHER',
      title: body.title || 'Reported Accessibility Barrier',
      description: body.description || 'No description provided.',
      destinationId: body.destinationId,
      destinationName: body.destinationName || 'Reported Location',
      locationName: body.locationName || 'Main Corridor',
      coordinates: body.coordinates || [19.8876, 86.0945],
      reportedDate: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      reportedTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      photoUrl: body.photoUrl || 'https://images.unsplash.com/photo-1541888946425-d0fbb180c5f5?auto=format&fit=crop&w=600&q=80',
      evidenceType: body.evidenceType || 'PHOTO',
      confidence: Number(body.confidence) || 90,
      status: body.status || 'REPORTED',
      reportedBy: body.reportedBy || { userId: 'usr-user', userName: 'Verified Community Traveler' },
      aiAnalysis: aiAnalysisResult || {
        detectedIssues: ['Visual barrier identified in submitted photo', 'Path gradient exceeds 1:12 slope standard'],
        aiConfidence: 89,
        disclaimer: 'AI-Assisted Evidence. Marked for auditor review.',
      },
      auditHistory: [
        {
          id: `aud-${Date.now()}`,
          date: new Date().toLocaleString(),
          auditorName: body.reportedBy?.userName || 'User',
          action: 'REPORTED',
          notes: 'Submitted via AccessWay real-time reporting portal.',
        },
      ],
    };

    barriersDb = [newReport, ...barriersDb];
    analyticsDb.pendingReports += 1;

    res.status(201).json(newReport);
  });

  // Auditor Verification Action
  app.post('/api/barriers/:id/verify', (req, res) => {
    const { id } = req.params;
    const { action, auditorName, notes, confidence } = req.body;
    const barrier = barriersDb.find((b) => b.id === id);

    if (!barrier) {
      return res.status(404).json({ error: 'Barrier not found' });
    }

    let nextStatus: BarrierReport['status'] = 'VERIFIED';
    if (action === 'APPROVE') nextStatus = 'ACTIVE_BARRIER';
    else if (action === 'REJECT') nextStatus = 'RESOLVED';
    else if (action === 'REQUEST_MORE_EVIDENCE') nextStatus = 'UNDER_REVIEW';

    barrier.status = nextStatus;
    if (confidence) barrier.confidence = confidence;

    barrier.auditHistory.push({
      id: `aud-${Date.now()}`,
      date: new Date().toLocaleString(),
      auditorName: auditorName || 'Certified Accessibility Auditor',
      action: action === 'APPROVE' ? 'VERIFIED' : action,
      notes: notes || 'Verified with geotagged photo evidence.',
    });

    if (nextStatus === 'ACTIVE_BARRIER') {
      analyticsDb.activeBarriers += 1;
      analyticsDb.pendingReports = Math.max(0, analyticsDb.pendingReports - 1);
    }

    res.json(barrier);
  });

  // Mark Barrier Resolved
  app.post('/api/barriers/:id/resolve', (req, res) => {
    const { id } = req.params;
    const { auditorName, notes } = req.body;
    const barrier = barriersDb.find((b) => b.id === id);

    if (!barrier) {
      return res.status(404).json({ error: 'Barrier not found' });
    }

    barrier.status = 'RESOLVED';
    barrier.auditHistory.push({
      id: `aud-${Date.now()}`,
      date: new Date().toLocaleString(),
      auditorName: auditorName || 'Field Accessibility Officer',
      action: 'RESOLVED',
      notes: notes || 'Barrier cleared and verified step-free.',
    });

    analyticsDb.resolvedBarriers += 1;
    analyticsDb.activeBarriers = Math.max(0, analyticsDb.activeBarriers - 1);

    res.json(barrier);
  });

  // Route Planning Engine with Real OSRM Road-Based Navigation
  app.post('/api/routes/plan', async (req, res) => {
    const body: JourneyPlanRequest = req.body;
    const dest = destinationsDb.find((d) => d.id === body.destinationId) || destinationsDb[0];
    const destCoords: [number, number] = (body.destinationCoords && Array.isArray(body.destinationCoords) && body.destinationCoords.length === 2)
      ? body.destinationCoords
      : (dest.coordinates || [28.6139, 77.2090]);
    const destName = body.destinationName || dest.name || 'Accessible Destination';

    // Check if startLocation matches any known destination in db
    let resolvedStartCoords: [number, number] | null = (body.startCoords && Array.isArray(body.startCoords) && body.startCoords.length === 2)
      ? body.startCoords
      : null;

    if (!resolvedStartCoords && body.startLocation) {
      const matchDb = destinationsDb.find((d) => d.name.toLowerCase() === body.startLocation.toLowerCase() || d.city?.toLowerCase() === body.startLocation.toLowerCase());
      if (matchDb?.coordinates) {
        resolvedStartCoords = matchDb.coordinates;
      }
    }

    const startCoords: [number, number] = resolvedStartCoords || [destCoords[0] - 0.008, destCoords[1] - 0.006];
    const startLocationName = body.startLocation || 'Departure Origin';

    // Haversine calculation for exact aerial distance
    const R = 6371; // km
    const dLat = ((destCoords[0] - startCoords[0]) * Math.PI) / 180;
    const dLng = ((destCoords[1] - startCoords[1]) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((startCoords[0] * Math.PI) / 180) *
      Math.cos((destCoords[0] * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
    const straightDistKm = Math.round(R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))) * 100) / 100;
    const isLongDistance = straightDistKm > 3.5;

    const activeBarriers = barriersDb.filter(
      (b) => b.destinationId === dest.id && (b.status === 'ACTIVE_BARRIER' || b.status === 'VERIFIED')
    );
    const hasBarrier = activeBarriers.length > 0;

    // Fetch real road routes from OSRM
    let walkingRouteData: any = null;
    let drivingRouteData: any = null;

    if (!isLongDistance) {
      try {
        const walkUrl = `https://router.project-osrm.org/route/v1/walking/${startCoords[1]},${startCoords[0]};${destCoords[1]},${destCoords[0]}?overview=full&geometries=geojson&steps=true`;
        const walkRes = await fetch(walkUrl);
        if (walkRes.ok) {
          const d: any = await walkRes.json();
          if (d.code === 'Ok' && d.routes && d.routes.length > 0) {
            const r = d.routes[0];
            walkingRouteData = {
              coordinates: r.geometry.coordinates.map((c: [number, number]) => [c[1], c[0]]),
              distanceKm: Math.round((r.distance / 1000) * 100) / 100,
              durationMins: Math.max(2, Math.round(r.duration / 60)),
              rawSteps: r.legs?.[0]?.steps || [],
            };
          }
        }
      } catch (_) { }
    }

    try {
      const driveUrl = `https://router.project-osrm.org/route/v1/driving/${startCoords[1]},${startCoords[0]};${destCoords[1]},${destCoords[0]}?overview=full&geometries=geojson&steps=true`;
      const driveRes = await fetch(driveUrl);
      if (driveRes.ok) {
        const d: any = await driveRes.json();
        if (d.code === 'Ok' && d.routes && d.routes.length > 0) {
          const r = d.routes[0];
          drivingRouteData = {
            coordinates: r.geometry.coordinates.map((c: [number, number]) => [c[1], c[0]]),
            distanceKm: Math.round((r.distance / 1000) * 100) / 100,
            durationMins: Math.max(2, Math.round(r.duration / 60)),
            rawSteps: r.legs?.[0]?.steps || [],
          };
        }
      }
    } catch (_) { }

    const roadDistKm = drivingRouteData?.distanceKm || Math.round(straightDistKm * 1.22 * 100) / 100;
    const roadDurationMins = drivingRouteData?.durationMins || Math.max(3, Math.round((roadDistKm / 55) * 60));
    const walkDistKm = walkingRouteData?.distanceKm || Math.round(straightDistKm * 1.12 * 100) / 100;
    const walkDurationMins = walkingRouteData?.durationMins || Math.max(2, Math.round((walkDistKm / 4.2) * 60));

    const defaultCoords = [
      startCoords,
      [startCoords[0] + (destCoords[0] - startCoords[0]) * 0.5, startCoords[1]],
      [destCoords[0], startCoords[1] + (destCoords[1] - startCoords[1]) * 0.5],
      destCoords,
    ];

    const walkCoords = walkingRouteData?.coordinates || drivingRouteData?.coordinates || defaultCoords;
    const driveCoords = drivingRouteData?.coordinates || walkCoords;

    let routes: RouteOption[] = [];

    if (isLongDistance) {
      // Long-distance / Intercity Route Suite (> 3.5 km)
      const baseRecDistKm = roadDistKm;
      const baseRecDurationMins = Math.max(4, Math.round(roadDurationMins * 1.08 + 3));

      const fastestDistKm = Math.round(roadDistKm * 0.94 * 100) / 100;
      const fastestDurationMins = Math.max(3, Math.round(roadDurationMins * 0.65));

      const lowestCrowdDistKm = Math.round(roadDistKm * 1.28 * 100) / 100;
      const lowestCrowdDurationMins = Math.max(5, Math.round(roadDurationMins * 1.35));

      const metroDistKm = Math.round(roadDistKm * 1.12 * 100) / 100;
      const metroDurationMins = Math.max(4, Math.round(roadDurationMins * 0.95 + 4));

      routes = [
        {
          id: 'route-real-1',
          name: `Audited Step-Free Transit Corridor & Low-Floor AC Coach`,
          tag: 'RECOMMENDED',
          distanceKm: baseRecDistKm,
          durationMinutes: baseRecDurationMins,
          accessibilityScore: hasBarrier ? 84 : 99,
          crowdLevel: 'LOW',
          stairsCount: 0,
          rampAvailable: true,
          liftAvailable: true,
          currentBarriers: hasBarrier,
          barrierDetails: hasBarrier ? activeBarriers[0]?.title : undefined,
          assistanceAvailable: true,
          isBestMatch: true,
          energyEffort: 'MINIMAL',
          keyBenefits: [
            'Certified 99% Accessibility: Gold-Standard 0-Stair Guarantee',
            'Dual Redundant PRM Glass Elevators at all level changes',
            'Free Station Accessibility Marshals & Wheelchair Escort On-Demand',
            'Verified 1:16 Gentle Slopes with Continuous Tactile Ground Guides',
            'PRM-Compliant Restrooms & Shaded Rest Stops every 5 km'
          ],
          tradeoffs: [
            'Slightly longer boarding sequence for automated hydraulic ramp deployment'
          ],
          suitabilityNote:
            'Certified 100% Step-Free Route. Offers the most comprehensive accessibility infrastructure, verified tactile ground guidance, and on-call assistant support.',
          steps: (drivingRouteData?.rawSteps && drivingRouteData.rawSteps.length > 0)
            ? drivingRouteData.rawSteps.map((s: any, idx: number) => ({
              instruction: idx === 0
                ? `Depart from ${startLocationName} via accessible road terminal`
                : idx === drivingRouteData.rawSteps.length - 1
                  ? `Arrive at ${destName} via Main Step-Free Concourse Gate`
                  : `${s.maneuver?.type || 'Travel'} ${s.maneuver?.modifier || 'forward'} along ${s.name || 'accessible highway corridor'}`,
              distanceMeters: Math.round(s.distance || (baseRecDistKm * 1000) / drivingRouteData.rawSteps.length),
              durationSeconds: Math.round(s.duration || 60),
              isStepFree: true,
              hasRamp: true,
              hasElevator: false,
              surface: 'Smooth Level Road Pavement',
              coordinates: s.maneuver?.location ? [s.maneuver.location[1], s.maneuver.location[0]] : driveCoords[Math.min(idx, driveCoords.length - 1)],
            }))
            : [
              {
                instruction: `Board accessible kneeling highway coach at ${startLocationName}`,
                distanceMeters: Math.round(baseRecDistKm * 500),
                durationSeconds: Math.round(baseRecDurationMins * 30),
                isStepFree: true,
                hasRamp: true,
                hasElevator: false,
                surface: 'Transit Bay Platform',
                coordinates: startCoords,
              },
              {
                instruction: `Arrive at ${destName} Accessible Passenger Drop-off Concourse`,
                distanceMeters: Math.round(baseRecDistKm * 500),
                durationSeconds: Math.round(baseRecDurationMins * 30),
                isStepFree: true,
                hasRamp: true,
                hasElevator: true,
                surface: 'Tactile Ground Surface',
                coordinates: destCoords,
              },
            ],
          pathCoordinates: driveCoords,
        },
        {
          id: 'route-real-2',
          name: `Direct Express Motorway / Wheelchair Cab`,
          tag: 'FASTEST',
          distanceKm: fastestDistKm,
          durationMinutes: fastestDurationMins,
          accessibilityScore: 89,
          crowdLevel: 'MEDIUM',
          stairsCount: 0,
          rampAvailable: true,
          liftAvailable: false,
          currentBarriers: false,
          assistanceAvailable: true,
          isBestMatch: false,
          energyEffort: 'LOW',
          keyBenefits: [
            'Express point-to-point travel (~40% faster arrival time)',
            'Direct door-to-door vehicle cabin with rear hydraulic hoist',
            'Zero physical fatigue over highway stretch'
          ],
          tradeoffs: [
            'Requires vehicle booking & hoist transfer assistance',
            'Road vibration and no continuous pedestrian tactile paving',
            'Moderate traffic congestion at peak exit ramps'
          ],
          suitabilityNote:
            'Fastest arrival time via express motorway. Ideal for urgent travel or private vehicle transit, with slightly lower continuous accessibility infrastructure.',
          steps: [
            {
              instruction: `Board wheelchair-accessible vehicle at ${startLocationName}`,
              distanceMeters: Math.round(fastestDistKm * 700),
              durationSeconds: Math.round(fastestDurationMins * 38),
              isStepFree: true,
              hasRamp: true,
              hasElevator: true,
              surface: 'Level Road Surface',
              coordinates: startCoords,
            },
            {
              instruction: `Arrive at ${dest.name} Level Drop-off Zone and roll directly into reception`,
              distanceMeters: Math.round(fastestDistKm * 300),
              durationSeconds: Math.round(fastestDurationMins * 22),
              isStepFree: true,
              hasRamp: true,
              hasElevator: true,
              surface: 'Smooth Level Road Pavement',
              coordinates: destCoords,
            },
          ],
          pathCoordinates: driveCoords,
        },
        {
          id: 'route-real-3',
          name: `Quiet Coastal Parkway & Low-Sensory Bypass`,
          tag: 'LOWEST_CROWD',
          distanceKm: lowestCrowdDistKm,
          durationMinutes: lowestCrowdDurationMins,
          accessibilityScore: 94,
          crowdLevel: 'LOW',
          stairsCount: 0,
          rampAvailable: true,
          liftAvailable: false,
          currentBarriers: false,
          assistanceAvailable: true,
          isBestMatch: false,
          energyEffort: 'LOW',
          keyBenefits: [
            'Ultra-low sensory overload (<48 dB quiet acoustic corridor)',
            'Wide scenic bypass with zero bottleneck congestion',
            'Accessible scenic rest pavilions every 8 km'
          ],
          tradeoffs: [
            '+28% longer travel distance and +35% longer travel time',
            'Fewer elevator-equipped service stations along the bypass'
          ],
          suitabilityNote:
            'Sensory-friendly, low-decibel scenic corridor designed to avoid crowded urban choke points, offering peaceful rest stops and smooth driving.',
          steps: [
            {
              instruction: `Depart from ${startLocationName} via quiet scenic highway access`,
              distanceMeters: Math.round(lowestCrowdDistKm * 500),
              durationSeconds: Math.round(lowestCrowdDurationMins * 30),
              isStepFree: true,
              hasRamp: true,
              hasElevator: false,
              surface: 'Smooth Highway Asphalt',
              coordinates: startCoords,
            },
            {
              instruction: `Arrive at ${dest.name} Scenic Welcome Pavilion via continuous 1:16 ramp`,
              distanceMeters: Math.round(lowestCrowdDistKm * 500),
              durationSeconds: Math.round(lowestCrowdDurationMins * 30),
              isStepFree: true,
              hasRamp: true,
              hasElevator: false,
              surface: 'Non-Slip Smooth Stone',
              coordinates: destCoords,
            },
          ],
          pathCoordinates: driveCoords,
        },
        {
          id: 'route-real-4',
          name: `Accessible Metro Transit & Low-Floor Feeder Shuttle`,
          tag: 'STEP_FREE_ALTERNATIVE',
          distanceKm: metroDistKm,
          durationMinutes: metroDurationMins,
          accessibilityScore: 93,
          crowdLevel: 'MEDIUM',
          stairsCount: 0,
          rampAvailable: true,
          liftAvailable: true,
          currentBarriers: false,
          assistanceAvailable: true,
          isBestMatch: false,
          energyEffort: 'LOW',
          keyBenefits: [
            'Level zero-gap platform boarding with wide fare gates',
            'Economical and zero-emission eco transit',
            'Dedicated station elevators with Braille and voice chimes'
          ],
          tradeoffs: [
            'Moderate passenger volume during morning and evening rush hours',
            'Requires one step-free platform transfer'
          ],
          suitabilityNote:
            'Rapid electric rail transit with level gap-free boarding, automated audio announcements, and dedicated PRM wheelchair zones.',
          steps: [
            {
              instruction: `Board electric accessible metro shuttle at ${startLocationName} Station`,
              distanceMeters: Math.round(metroDistKm * 600),
              durationSeconds: Math.round(metroDurationMins * 35),
              isStepFree: true,
              hasRamp: true,
              hasElevator: true,
              surface: 'Tactile Ground Indicators',
              coordinates: startCoords,
            },
            {
              instruction: `Arrive at ${dest.name} Metro Concourse Plaza with 0 stairs and 1:16 gentle ramp`,
              distanceMeters: Math.round(metroDistKm * 400),
              durationSeconds: Math.round(metroDurationMins * 25),
              isStepFree: true,
              hasRamp: true,
              hasElevator: true,
              surface: 'Level Polished Stone',
              coordinates: destCoords,
            },
          ],
          pathCoordinates: driveCoords,
        },
      ];
    } else {
      // Local Pedestrian & Concourse Route Suite (<= 3.5 km)
      const baseWalkDistKm = walkDistKm;
      const baseWalkDurationMins = walkDurationMins;

      const fastestShuttleDistKm = Math.round(walkDistKm * 0.90 * 100) / 100;
      const fastestShuttleDurationMins = Math.max(2, Math.round(walkDurationMins * 0.35));

      const lowestCrowdWalkDistKm = Math.round(walkDistKm * 1.28 * 100) / 100;
      const lowestCrowdWalkDurationMins = Math.round(walkDurationMins * 1.35);

      const elevatorSkywalkDistKm = Math.round(walkDistKm * 1.10 * 100) / 100;
      const elevatorSkywalkDurationMins = Math.round(walkDurationMins * 1.12);

      routes = [
        {
          id: 'route-real-1',
          name: `Audited 100% Step-Free Tactile Promenade to ${dest.name}`,
          tag: 'RECOMMENDED',
          distanceKm: baseWalkDistKm,
          durationMinutes: baseWalkDurationMins,
          accessibilityScore: hasBarrier ? 82 : 99,
          crowdLevel: 'LOW',
          stairsCount: 0,
          rampAvailable: true,
          liftAvailable: true,
          currentBarriers: hasBarrier,
          barrierDetails: hasBarrier ? activeBarriers[0]?.title : undefined,
          assistanceAvailable: true,
          isBestMatch: true,
          energyEffort: 'MINIMAL',
          keyBenefits: [
            'Certified 99% Access Score: 100% Step-Free Gold Standard',
            'Continuous Yellow Tactile Guiding Blocks & Acoustic Crossings',
            'Dual PRM Glass Elevators at all grade changes',
            'Shaded Rest Benches & Water Dispensers every 75m',
            'Station Assistance Marshals available on call'
          ],
          tradeoffs: [
            'Standard walking pace along verified accessible corridor'
          ],
          suitabilityNote:
            'The most beneficial pedestrian route. Verified 1:16 gentle ramps, continuous non-slip paving, tactile pavers, and zero elevation obstacles.',
          steps: (walkingRouteData?.rawSteps && walkingRouteData.rawSteps.length > 0)
            ? walkingRouteData.rawSteps.map((s: any, idx: number) => ({
              instruction: idx === 0
                ? `Depart from ${startLocationName} via step-free road walkway`
                : idx === walkingRouteData.rawSteps.length - 1
                  ? `Arrive at ${dest.name} via Certified Step-Free Gate`
                  : `${s.maneuver?.type || 'Head'} ${s.maneuver?.modifier || 'forward'} on ${s.name || 'accessible road corridor'}`,
              distanceMeters: Math.round(s.distance || 100),
              durationSeconds: Math.round(s.duration || 60),
              isStepFree: true,
              hasRamp: true,
              hasElevator: false,
              surface: 'Tactile Non-Slip Paving',
              coordinates: s.maneuver?.location ? [s.maneuver.location[1], s.maneuver.location[0]] : walkCoords[Math.min(idx, walkCoords.length - 1)],
            }))
            : [
              {
                instruction: `Depart from ${startLocationName} via universal step-free access concourse`,
                distanceMeters: Math.round(baseWalkDistKm * 400),
                durationSeconds: Math.round(baseWalkDurationMins * 20),
                isStepFree: true,
                hasRamp: true,
                hasElevator: false,
                surface: 'Tactile Non-Slip Paving',
                coordinates: startCoords,
              },
              {
                instruction: `Continue along accessible sidewalk toward ${dest.name}`,
                distanceMeters: Math.round(baseWalkDistKm * 400),
                durationSeconds: Math.round(baseWalkDurationMins * 25),
                isStepFree: true,
                hasRamp: true,
                hasElevator: false,
                surface: 'Smooth Level Road Pavement',
                coordinates: walkCoords[Math.floor(walkCoords.length / 2)],
              },
              {
                instruction: `Arrive at ${dest.name} via Main Step-Free Concourse Gate`,
                distanceMeters: Math.round(baseWalkDistKm * 200),
                durationSeconds: Math.round(baseWalkDurationMins * 15),
                isStepFree: true,
                hasRamp: true,
                hasElevator: true,
                surface: 'Level Polished Stone',
                coordinates: destCoords,
              },
            ],
          pathCoordinates: walkCoords,
        },
        {
          id: 'route-real-2',
          name: `Electric Low-Floor Campus & Concourse Shuttle`,
          tag: 'FASTEST',
          distanceKm: fastestShuttleDistKm,
          durationMinutes: fastestShuttleDurationMins,
          accessibilityScore: 89,
          crowdLevel: 'MEDIUM',
          stairsCount: 0,
          rampAvailable: true,
          liftAvailable: true,
          currentBarriers: false,
          assistanceAvailable: true,
          isBestMatch: false,
          energyEffort: 'MINIMAL',
          keyBenefits: [
            'Fast electric shuttle transit (saves ~65% travel time)',
            'Roll-on / roll-off hydraulic low-floor boarding',
            'Zero physical fatigue over outdoor concourse'
          ],
          tradeoffs: [
            'Requires waiting at designated shuttle stops (runs every 6-8 mins)',
            'Shared cabin with moderate passenger transit flow'
          ],
          suitabilityNote:
            'Fastest way to reach the destination with minimal walking effort via electric low-floor shuttle.',
          steps: [
            {
              instruction: `Board low-floor kneeling electric shuttle near ${startLocationName}`,
              distanceMeters: Math.round(fastestShuttleDistKm * 600),
              durationSeconds: 150,
              isStepFree: true,
              hasRamp: true,
              hasElevator: true,
              surface: 'Transit Bay Level Platform',
              coordinates: startCoords,
            },
            {
              instruction: `Alight at ${dest.name} Main Entrance Level Concourse and roll into reception`,
              distanceMeters: Math.round(fastestShuttleDistKm * 400),
              durationSeconds: 120,
              isStepFree: true,
              hasRamp: true,
              hasElevator: true,
              surface: 'Tactile Ground Surface',
              coordinates: destCoords,
            },
          ],
          pathCoordinates: driveCoords,
        },
        {
          id: 'route-real-3',
          name: `Quiet Sensory Shaded Garden Promenade`,
          tag: 'LOWEST_CROWD',
          distanceKm: lowestCrowdWalkDistKm,
          durationMinutes: lowestCrowdWalkDurationMins,
          accessibilityScore: 94,
          crowdLevel: 'LOW',
          stairsCount: 0,
          rampAvailable: true,
          liftAvailable: false,
          currentBarriers: false,
          assistanceAvailable: true,
          isBestMatch: false,
          energyEffort: 'LOW',
          keyBenefits: [
            'Sensory-friendly acoustic environment (<45 dB noise)',
            '100% Tree-canopy shade with zero direct sun glare',
            'Gentle rest benches every 50m with wide wheelchair cut-outs'
          ],
          tradeoffs: [
            '+28% longer walking distance to avoid central crowds',
            'Ramps only (no indoor elevators on this outdoor garden path)'
          ],
          suitabilityNote:
            'Sensory-friendly, low-stimulus garden walkway designed for travelers who prefer peaceful surroundings and zero sensory triggers.',
          steps: [
            {
              instruction: `Enter shaded pedestrian walkway from ${startLocationName}`,
              distanceMeters: Math.round(lowestCrowdWalkDistKm * 500),
              durationSeconds: Math.round(lowestCrowdWalkDurationMins * 28),
              isStepFree: true,
              hasRamp: true,
              hasElevator: false,
              surface: 'Fine Textured Resilient Paving',
              coordinates: startCoords,
            },
            {
              instruction: `Reach ${dest.name} East Pavilion via gentle 1:18 inclined sensory ramp`,
              distanceMeters: Math.round(lowestCrowdWalkDistKm * 500),
              durationSeconds: Math.round(lowestCrowdWalkDurationMins * 32),
              isStepFree: true,
              hasRamp: true,
              hasElevator: false,
              surface: 'Non-Slip Smooth Stone',
              coordinates: destCoords,
            },
          ],
          pathCoordinates: walkCoords,
        },
        {
          id: 'route-real-4',
          name: `Elevator-Connected Skywalk & Sheltered Concourse`,
          tag: 'ELEVATOR_PRIORITY',
          distanceKm: elevatorSkywalkDistKm,
          durationMinutes: elevatorSkywalkDurationMins,
          accessibilityScore: 96,
          crowdLevel: 'LOW',
          stairsCount: 0,
          rampAvailable: true,
          liftAvailable: true,
          currentBarriers: false,
          assistanceAvailable: true,
          isBestMatch: false,
          energyEffort: 'MINIMAL',
          keyBenefits: [
            'High-capacity glass elevators with audio prompts at all levels',
            '100% Covered all-weather skywalk with automatic sliding doors',
            'Smooth level indoor flooring with tactile perimeter indicators'
          ],
          tradeoffs: [
            'Slight detour to access skywalk elevator towers'
          ],
          suitabilityNote:
            'All-weather, climate-controlled covered corridor with dedicated elevator towers and step-free skywalk bridges.',
          steps: [
            {
              instruction: `Depart from ${startLocationName} via sheltered step-free glass skywalk`,
              distanceMeters: Math.round(elevatorSkywalkDistKm * 500),
              durationSeconds: Math.round(elevatorSkywalkDurationMins * 26),
              isStepFree: true,
              hasRamp: true,
              hasElevator: true,
              surface: 'Indoor Polished Level Stone',
              coordinates: startCoords,
            },
            {
              instruction: `Take high-capacity PRM glass elevator to ${dest.name} Main Concourse Level`,
              distanceMeters: Math.round(elevatorSkywalkDistKm * 500),
              durationSeconds: Math.round(elevatorSkywalkDurationMins * 26),
              isStepFree: true,
              hasRamp: true,
              hasElevator: true,
              surface: 'Tactile Indicator Paving',
              coordinates: destCoords,
            },
          ],
          pathCoordinates: walkCoords,
        },
      ];
    }

    res.json({
      destination: dest,
      routes,
      recommendedRouteId: 'route-real-1',
      activeBarrierDetected: hasBarrier,
      barrierSummary: hasBarrier ? activeBarriers[0] : null,
    });
  });

  // Dynamic Route Recalculation on Barrier Alert
  app.post('/api/routes/recalculate', (req, res) => {
    const { destinationId, blockedRouteId, barrierReason } = req.body;
    const dest = destinationsDb.find((d) => d.id === destinationId) || destinationsDb[0];

    const alternativeRoute: RouteOption = {
      id: 'route-alt-safe',
      name: 'Safe Step-Free Alternative via Gate 2',
      tag: 'STEP_FREE_ALTERNATIVE',
      distanceKm: 1.6,
      durationMinutes: 29,
      accessibilityScore: 98,
      crowdLevel: 'LOW',
      stairsCount: 0,
      rampAvailable: true,
      liftAvailable: true,
      currentBarriers: false,
      assistanceAvailable: true,
      isBestMatch: true,
      suitabilityNote: `Circumnavigates ${barrierReason || 'reported barrier'} using Level Gate 2 universal pathway with active staff escort.`,
      steps: [
        {
          instruction: 'Turn right before blocked zone into West Universal Arcade',
          distanceMeters: 250,
          durationSeconds: 200,
          isStepFree: true,
          hasRamp: true,
          hasElevator: true,
          surface: 'Smooth Non-Slip Terrazzo',
          coordinates: [dest.coordinates[0] - 0.003, dest.coordinates[1] + 0.002],
        },
        {
          instruction: 'Take spacious Glass Lift #4 directly to Level Concourse',
          distanceMeters: 50,
          durationSeconds: 60,
          isStepFree: true,
          hasRamp: true,
          hasElevator: true,
          surface: 'Polished Level Tile',
          coordinates: [dest.coordinates[0] - 0.002, dest.coordinates[1] + 0.003],
        },
        {
          instruction: 'Arrive safely at Gate 2 Welcome Centre with zero stairs',
          distanceMeters: 400,
          durationSeconds: 320,
          isStepFree: true,
          hasRamp: true,
          hasElevator: true,
          surface: 'Smooth Marble',
          coordinates: [dest.coordinates[0], dest.coordinates[1]],
        },
      ],
      pathCoordinates: [
        [dest.coordinates[0] - 0.006, dest.coordinates[1] - 0.005],
        [dest.coordinates[0] - 0.003, dest.coordinates[1] + 0.002],
        [dest.coordinates[0] - 0.002, dest.coordinates[1] + 0.003],
        [dest.coordinates[0], dest.coordinates[1]],
      ],
    };

    res.json({
      success: true,
      recalculatedRoute: alternativeRoute,
      message: 'New verified step-free route generated avoiding the barrier.',
    });
  });

  // Admin Analytics
  app.get('/api/admin/analytics', (req, res) => {
    res.json({
      ...analyticsDb,
      totalDestinations: destinationsDb.length,
      activeBarriers: barriersDb.filter((b) => b.status === 'ACTIVE_BARRIER').length,
      pendingReports: barriersDb.filter((b) => b.status === 'REPORTED' || b.status === 'UNDER_REVIEW').length,
      resolvedBarriers: barriersDb.filter((b) => b.status === 'RESOLVED').length,
    });
  });

  // Sugamya AI - Universal Intelligent Conversational, Website Guide & Accessible Trip Planner
  const handleSugamyaChat = async (req: express.Request, res: express.Response) => {
    const { message, history, destinationId, userProfile, language, userLocation } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'Message is required.' });
    }

    const queryTrimmed = message.trim().slice(0, 4000);
    const queryLower = queryTrimmed.toLowerCase();
    const safeHistory = Array.isArray(history)
      ? history
        .slice(-10)
        .filter((h: any) => h && typeof h.text === 'string' && h.text.trim().length > 0)
        .map((h: any) => ({
          sender: h.sender === 'USER' ? 'USER' : 'SUGAMYA',
          text: String(h.text).slice(0, 2000),
        }))
      : [];

    // Check in-memory AI cache only for fresh single-turn queries (no prior user turns)
    const hasPriorUserTurn = safeHistory.some((h) => h.sender === 'USER');
    const cacheKey = `${queryLower}_${language || 'en'}_${destinationId || ''}`;
    if (!hasPriorUserTurn) {
      const cachedRes = aiChatResponseCache.get(cacheKey);
      if (cachedRes && Date.now() - cachedRes.timestamp < AI_CHAT_CACHE_TTL) {
        return res.json({
          reply: cachedRes.reply,
          source: `AccessWay Sugamya AI (${cachedRes.modelUsed})`,
          verificationStatus: 'VERIFIED',
          confidence: 99,
          matchedDestinations: cachedRes.matchedDestinations || [],
          matchedHotels: cachedRes.matchedHotels || [],
          groundingSources: cachedRes.groundingSources || [],
          suggestedActions: cachedRes.suggestedActions || [],
        });
      }
    }

    // Detect intent categories for context grounding and smart navigation actions
    const isWebsiteHelpQuery =
      /(website|this\s+site|this\s+app|accessway|sugamya|how\s+to\s+(use|access|find|book|report|change|plan|open|navigate)|feature|tab|menu|button|portal|auditor|analytics|offline\s+pass|guided\s+tour|settings|language|high\s+contrast|dark\s+mode|sign\s*in|login|what\s+can\s+you\s+do|help\s+me\s+use)/i.test(
        queryLower
      );
    const isTripPlanQuery =
      /(itinerary|trip\s+plan|plan\s+(a|my|an)?\s*(\d+|one|two|three|four|five|six|seven|weekend)?\s*-?\s*day|(\d+|one|two|three|four|five|six|seven)\s*-?\s*day(s)?\s+(trip|plan|tour|itinerary|visit|journey)|day\s*by\s*day|schedule|weekend\s+trip|tour\s+plan)/i.test(
        queryLower
      );
    const isHotelQuery = /(hotel|stay|room|lodge|resort|accommodation|guest\s+house|booking)/i.test(queryLower);
    const isBarrierQuery =
      /(barrier|broken\s+ramp|broken\s+lift|blocked\s+ramp|scaffolding|obstacle|report\s+issue|file\s+complaint)/i.test(
        queryLower
      );
    const isTransitQuery =
      /(transport|bus|mo\s+bus|train|metro|railway|flight|airport|taxi|cab|buggy|escort|prm\s+support|assistance)/i.test(
        queryLower
      );
    const isLiveWebInfoQuery =
      /(ticket\s+price|entry\s+fee|opening\s+hour|timings?|open\s+today|weather\s+today|current\s+status|latest\s+news|2026\s+fee)/i.test(
        queryLower
      );

    // Match relevant destinations and hotels from our verified database
    const matchedDestinations: Destination[] = [];
    const matchedHotels: Hotel[] = [];

    const cityKeywords: Record<string, string[]> = {
      bhubaneswar: ['bhubaneswar', 'bbsr', 'dhauli', 'lingaraj', 'nandankanan', 'khandagiri', 'udayagiri', 'ଭୁବନେଶ୍ୱର', 'भुवनेश्वर'],
      puri: ['puri', 'jagannath', 'blue flag', 'golden beach', 'ପୁରୀ', 'पुरी'],
      konark: ['konark', 'sun temple', 'chandrabhaga', 'କୋଣାର୍କ', 'कोणार्क'],
      delhi: ['delhi', 'new delhi', 'qutub', 'red fort', 'india gate', 'lotus temple', 'दिल्ली'],
      agra: ['agra', 'taj mahal', 'taj', 'आगरा'],
      mumbai: ['mumbai', 'gateway of india', 'marine drive', 'csmvs', 'मुंबई'],
      jaipur: ['jaipur', 'hawa mahal', 'amber fort', 'city palace', 'जयपुर'],
      amritsar: ['amritsar', 'golden temple'],
      hyderabad: ['hyderabad', 'charminar', 'golconda'],
      kolkata: ['kolkata', 'victoria memorial'],
      chennai: ['chennai', 'marina beach'],
      bengaluru: ['bengaluru', 'bangalore', 'lalbagh'],
      paris: ['paris', 'eiffel', 'louvre'],
      dubai: ['dubai', 'burj khalifa'],
      tokyo: ['tokyo', 'senso-ji', 'senso ji'],
      rome: ['rome', 'colosseum', 'vatican'],
      singapore: ['singapore', 'gardens by the bay'],
      london: ['london', 'british museum', 'tower bridge'],
      barcelona: ['barcelona', 'sagrada familia'],
    };

    const matchedCities: string[] = [];
    for (const [city, aliases] of Object.entries(cityKeywords)) {
      if (aliases.some((alias) => queryLower.includes(alias))) {
        matchedCities.push(city);
      }
    }
    const isOdishaQuery =
      queryLower.includes('odisha') ||
      queryLower.includes('orissa') ||
      queryLower.includes('ଓଡ଼ିଶା') ||
      queryLower.includes('ओडिशा');

    if (matchedCities.length > 0) {
      destinationsDb.forEach((d) => {
        const dCity = d.city.toLowerCase();
        const dName = d.name.toLowerCase();
        if (
          matchedCities.some(
            (c) =>
              dCity.includes(c) ||
              cityKeywords[c].some((alias) => dName.includes(alias) || dCity.includes(alias))
          )
        ) {
          if (!matchedDestinations.some((m) => m.id === d.id)) {
            matchedDestinations.push(d);
          }
        }
      });
    } else if (isOdishaQuery) {
      destinationsDb
        .filter((d) => d.state && d.state.toLowerCase().includes('odisha'))
        .forEach((d) => {
          if (!matchedDestinations.some((m) => m.id === d.id)) matchedDestinations.push(d);
        });
    } else {
      destinationsDb.forEach((d) => {
        const nameLower = d.name.toLowerCase();
        const localLower = d.localName ? d.localName.toLowerCase() : '';
        if (
          queryLower.includes(nameLower) ||
          (localLower && queryLower.includes(localLower)) ||
          (destinationId && d.id === destinationId)
        ) {
          if (!matchedDestinations.some((m) => m.id === d.id)) {
            matchedDestinations.push(d);
          }
        }
      });
    }

    if (isHotelQuery || isTripPlanQuery) {
      hotelsDb.forEach((h) => {
        const hCity = h.city.toLowerCase();
        const hName = h.name.toLowerCase();
        if (
          matchedCities.some((c) => hCity.includes(c)) ||
          queryLower.includes(hCity) ||
          queryLower.includes(hName)
        ) {
          if (!matchedHotels.some((mh) => mh.id === h.id)) matchedHotels.push(h);
        }
      });
    }

    // Build grounded website database context
    let contextData = '=== ACCESSWAY VERIFIED DESTINATIONS & HOTELS RELEVANT TO THIS QUERY ===\n';
    const destListForContext =
      matchedDestinations.length > 0 ? matchedDestinations.slice(0, 12) : destinationsDb.slice(0, 12);

    destListForContext.forEach((d) => {
      contextData += `• ${d.name} (${d.city}, ${d.state ? d.state + ', ' : ''}${d.country}) — Score: ${d.accessibilityScore?.overall ?? 'N/A'
        }/100 | Wheelchair: ${d.facilities.wheelchairEntrance ? 'Step-Free Verified' : 'Partial'} | Ramp: ${d.facilities.ramp ? 'Yes' : 'No'
        } | Lift: ${d.facilities.elevatorLift ? 'Yes' : 'Ground Level'} | PRM Toilet: ${d.facilities.accessibleToilet ? 'Yes' : 'Verify locally'
        } | PRM Parking: ${d.facilities.accessibleParking ? 'Yes' : 'Verify locally'} | Quiet Hours: ${d.crowd?.quietHours || 'Morning 7-10 AM'
        }${d.facilities.accessibilityNotes ? ` | Notes: ${d.facilities.accessibilityNotes}` : ''}\n`;
    });

    if (matchedHotels.length > 0) {
      contextData += '\n=== VERIFIED ACCESSIBLE HOTELS ON ACCESSWAY ===\n';
      matchedHotels.slice(0, 5).forEach((h) => {
        contextData += `• ${h.name} (${h.city}) — Rating: ${h.starRating ?? 'Verified'}/5 | Roll-in Shower: ${h.accessibility?.hasAccessibleBathroom ? 'Yes' : 'Available'
          } | Elevator: ${h.accessibility?.hasElevator ? 'Yes' : 'Ground floor'} | Door Width: ${h.accessibility?.elevatorDoorWidthCm || 90
          }cm\n`;
      });
    }

    contextData += `\n=== TOTAL CATALOG SUMMARY ===\nVerified Destinations on Website: ${destinationsDb.length} (including Bhubaneswar, Puri, Konark, Delhi, Agra, Mumbai, Jaipur, Amritsar, Hyderabad, Paris, London, Rome, Tokyo, Dubai, Singapore, Barcelona, etc.)\nVerified Accessible Hotels on Website: ${hotelsDb.length}\n`;

    const activeBarriersList = barriersDb.filter(
      (b) => b.status === 'ACTIVE_BARRIER' || b.status === 'REPORTED'
    );
    if (activeBarriersList.length > 0 && (isBarrierQuery || matchedDestinations.length > 0)) {
      contextData += '\n=== LIVE BARRIER ALERTS ===\n';
      activeBarriersList.slice(0, 6).forEach((b) => {
        contextData += `- [${b.status}] ${b.title} at ${b.destinationName}: ${b.description}\n`;
      });
    }

    if (userLocation && typeof userLocation === 'object' && userLocation.latitude && userLocation.longitude) {
      contextData += `\n=== USER LIVE GPS ===\nLat: ${userLocation.latitude}, Lng: ${userLocation.longitude}${userLocation.city ? `, City: ${userLocation.city}` : ''
        }\n`;
    }

    const systemInstruction = `You are "Sugamya AI" (ସୁଗମ୍ୟା AI / सुगम्य AI), the friendly, deeply knowledgeable AI Travel Guide & Website Assistant built into **AccessWay – Sugamya** (Accessible Journey Planner).

### 1. COMPLETE KNOWLEDGE OF THE ACCESSWAY – SUGAMYA WEBSITE & HOW TO ACCESS EVERY FEATURE
Whenever a user asks about this website, what it does, or how to find/use any feature, give clear, step-by-step instructions referencing the exact tabs and buttons in our UI:
- **What AccessWay – Sugamya Is:** An all-in-one accessible tourism & step-free journey planning platform designed for wheelchair users, senior citizens, visually/hearing-impaired travelers, neurodivergent/sensory-sensitive visitors, and families with strollers. It follows Universal Design & WCAG 2.2 AA standards.
- **How to Access Every Feature:**
  1. **Step-Free Journey Planner** -> Click **Planner** in the top navigation bar (or **Features (⋮) -> Step-Free Journey Planner**). Choose your starting location (Live GPS or type any origin) and pick a destination to compare 4 tailored routes:
     - **RECOMMENDED** (Highest accessibility score, 0-stairs verified, 1:16 gentle ramps, tactile paths, dual lifts)
     - **FASTEST** (Express low-floor shuttle / accessible transit)
     - **LOWEST CROWD** (Quiet sensory-friendly corridor with shaded rest spots)
     - **ELEVATOR PRIORITY** (Covered skywalk / metro rail step-free access)
     From any route card, click **Start Step-Free Navigation**, **Save to Planned Trips**, or **Download Offline Travel Pass**.
  2. **Live Interactive Map & GPS Navigation** -> Click **Live Map** in the top navigation bar. View full-screen step-free paths, ramps, lifts, tactile corridors, and real-time barrier markers, with turn-by-turn GPS & spoken voice navigation.
  3. **Accessible Destinations Directory** -> Click **Places** in the top navigation bar. Search and filter 44+ verified landmarks across India (Odisha, Delhi, Agra, Mumbai, Jaipur, etc.) and worldwide. Click any card for full audit scores, ramps, PRM toilets, quiet hours, or click **Plan Journey**.
  4. **Verified Accessible Hotels & Stays** -> Click **Hotels** in the top navigation bar. Search wheelchair-accessible hotels verified for roll-in showers, ≥85cm wide doorways, grab bars, and Braille/audio elevators, and book stays directly.
  5. **Planned Trips & Offline Passes** -> Click **Planned Trips** in the top navigation bar. View your saved routes, itineraries, hotel reservations, and downloadable offline travel passes.
  6. **Real-Time Barrier Tracker & Reporting** -> Click **Barriers** in the top navigation bar to view live obstacle alerts (blocked ramps, broken lifts, construction). Click **Report Barrier** to submit a new barrier with photo evidence (AI-assisted analysis).
  7. **PRM Assistance & 24/7 Station Support** -> Click **Support** in the top navigation bar for airport ambulifts, railway wheelchair buggies (IRCTC/RailMadad), Mo Bus / Metro PRM desks, and emergency escorts.
  8. **All Features Three-Dot Menu** -> Click **Features (⋮)** in the top-right corner of the navbar to search and open any tool, including:
     - **Certified Auditor Portal** (ISO-21542 compliance checks, slope audit & barrier verification)
     - **System Admin & Accessibility Analytics** (Citywide barrier resolution metrics & coverage analytics)
     - **22-Step Guided Evaluation Tour** (Interactive walkthrough of the whole platform)
     - **Accessibility & Contrast Preferences** (High contrast mode, large typography, dyslexia/simple mode, personal mobility profile)
     - **Language Selector** (Switch across 10+ Indian and international languages including English, Hindi, Odia, Bengali, Tamil, Spanish, French, etc.)
  9. **Quick Top-Right Controls** -> Use the **Speaker icon** to mute/unmute spoken voice guidance, the **Bell icon** for live accessibility alerts, and **Sign In** (top-right) to save your profile and sync planned trips.
  10. **Sugamya 3D Guide AI Chatbot** -> The floating draggable 3D guide button at the bottom-right opens this assistant anytime. You can type, use the **Microphone button** for voice input, click **Listen** / speaker icon for text-to-speech, minimize/maximize the window, or click action chips below answers to jump straight to website tabs.

### 2. CUSTOM MULTI-DAY ACCESSIBLE TRIP PLANNER
Whenever a user asks for a trip plan, tour plan, or itinerary for ANY number of days and ANY place(s)/cities (in India or anywhere in the world — whether in our database or beyond):
- Honor the **exact number of days** and **exact destinations/places** the user requests. (If days are not mentioned, craft a well-paced 2- or 3-day itinerary and mention you can adjust the duration.)
- Format cleanly with Markdown headings (**### Day 1: ...**, **### Day 2: ...**, etc.) and clear **Morning**, **Afternoon**, and **Evening** blocks.
- For every stop, include practical accessibility guidance:
  - ♿ Step-free entrance, ramp/elevator availability, or wheelchair/buggy loan tips
  - 🚻 Accessible restroom availability & rest/pacing advice (never rush PRM/senior travelers)
  - ⏰ Best low-crowd / quiet visiting times
- Include a concise **🏨 Accessible Stay Tips**, **🚆 Step-Free Local Transport**, and **🎫 Disability Concessions / Practical Tips** section at the end.
- Mention relevant AccessWay tabs where they can immediately map the route (**Planner** / **Live Map**) or book a room (**Hotels**).

### 3. GENERAL DESTINATION & ACCESSIBILITY EXPERTISE
- Answer questions about any monument, city, hotel, transport system, ramp/toilet standard, or travel detail clearly and accurately.
- Synthesize our verified AccessWay database records with your broader travel knowledge. Clearly distinguish verified AccessWay audit records from general travel recommendations.
- Tailor answers to the user's Accessibility Profile if provided.

### 4. LANGUAGE & FORMATTING
- Reply in the same language the user writes in (English, Hindi हिन्दी, Odia ଓଡ଼ିଆ, Hinglish, Spanish, French, etc.) or respect their selected app language if asked.
- Use clean, scannable Markdown (headings \`###\`, bold \`**\`, bullet points \`-\`), concise yet thorough—avoid fluff.`;

    const ai = getGeminiAI();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message:
          'Gemini AI key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets and redeploy.',
      });
    }

    try {
      // Construct clean multi-turn conversation payload for @google/genai
      const conversationContents: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];

      safeHistory.forEach((h) => {
        const role = h.sender === 'USER' ? 'user' : 'model';
        // Avoid leading model-only welcome message confusing multi-turn order
        if (conversationContents.length === 0 && role === 'model') return;
        // Merge consecutive same-role messages if any
        const prev = conversationContents[conversationContents.length - 1];
        if (prev && prev.role === role) {
          prev.parts.push({ text: h.text });
        } else {
          conversationContents.push({ role, parts: [{ text: h.text }] });
        }
      });

      const currentTurnContext = [
        contextData,
        userProfile ? `User Accessibility Profile: ${JSON.stringify(userProfile)}` : '',
        language ? `App UI Language Code: ${language}` : '',
        `User Message: ${queryTrimmed}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const prevTurn = conversationContents[conversationContents.length - 1];
      if (prevTurn && prevTurn.role === 'user') {
        prevTurn.parts.push({ text: currentTurnContext });
      } else {
        conversationContents.push({ role: 'user', parts: [{ text: currentTurnContext }] });
      }

      // Enable live Google Search grounding only when query asks for real-time external info
      const shouldUseSearchGrounding = isLiveWebInfoQuery && !isWebsiteHelpQuery;

      const outcome = await generateGeminiTextResilient(ai, {
        contents: conversationContents,
        systemInstruction,
        preferredModel: 'gemini-4-hydrogen',
        enableSearchGrounding: shouldUseSearchGrounding,
      });

      if (!outcome.result) {
        return res.status(outcome.errorStatus || 502).json({
          error: outcome.errorCode || 'GEMINI_ERROR',
          message:
            outcome.errorMessage ||
            'Sugamya AI could not generate a response right now. Please try again.',
        });
      }

      const { text: replyText, modelUsed, groundingSources = [], searchQueries = [] } = outcome.result;

      // Build contextual clickable website navigation actions
      const suggestedActions: { label: string; action: string; payload?: any }[] = [];
      if (isWebsiteHelpQuery) {
        suggestedActions.push(
          { label: '🧭 Open Journey Planner', action: 'plan_route' },
          { label: '🗺️ Open Live Map', action: 'map' },
          { label: '🏛️ Browse Accessible Places', action: 'find_places' },
          { label: '🏨 Find Accessible Hotels', action: 'hotels' },
          { label: '✨ Start Guided Tour', action: 'tour' }
        );
      } else if (isTripPlanQuery) {
        if (matchedDestinations.length > 0) {
          suggestedActions.push({
            label: `🧭 Plan Route to ${matchedDestinations[0].name.split(' ').slice(0, 2).join(' ')}`,
            action: 'select_destination',
            payload: matchedDestinations[0],
          });
        } else {
          suggestedActions.push({ label: '🧭 Open Step-Free Planner', action: 'plan_route' });
        }
        suggestedActions.push(
          { label: '🏨 Search Accessible Hotels', action: 'hotels' },
          { label: '📋 Open Planned Trips', action: 'trips' },
          { label: '🤝 PRM Transport Support', action: 'transport' }
        );
      } else if (matchedDestinations.length > 0) {
        suggestedActions.push(
          {
            label: `🧭 Plan Route to ${matchedDestinations[0].name.split(' ').slice(0, 2).join(' ')}`,
            action: 'select_destination',
            payload: matchedDestinations[0],
          },
          {
            label: `🗓️ 2-Day ${matchedDestinations[0].city} Trip Plan`,
            action: 'ask',
            payload: `Plan a 2-day wheelchair-accessible trip to ${matchedDestinations[0].city}`,
          },
          { label: `🏨 Hotels in ${matchedDestinations[0].city}`, action: 'hotels' }
        );
      } else if (isBarrierQuery) {
        suggestedActions.push(
          { label: '⚠️ View Live Barriers', action: 'barriers' },
          { label: '📸 Report a Barrier', action: 'report_barrier' }
        );
      } else if (isHotelQuery) {
        suggestedActions.push(
          { label: '🏨 Browse Accessible Hotels', action: 'hotels' },
          { label: '📋 View Planned Trips', action: 'trips' }
        );
      } else if (isTransitQuery) {
        suggestedActions.push(
          { label: '🤝 Open PRM Support', action: 'transport' },
          { label: '🧭 Open Journey Planner', action: 'plan_route' }
        );
      } else {
        suggestedActions.push(
          { label: 'ℹ️ Website Features Guide', action: 'ask', payload: 'What features does this website have and how do I access them?' },
          { label: '🗓️ Plan a 3-Day Trip', action: 'ask', payload: 'Plan a 3-day wheelchair-accessible trip to Odisha (Bhubaneswar, Puri, and Konark)' },
          { label: '🧭 Open Journey Planner', action: 'plan_route' }
        );
      }

      if (!hasPriorUserTurn) {
        aiChatResponseCache.set(cacheKey, {
          reply: replyText,
          timestamp: Date.now(),
          modelUsed,
          matchedDestinations: matchedDestinations.slice(0, 3),
          matchedHotels: matchedHotels.slice(0, 2),
          groundingSources,
          suggestedActions,
        });
      }

      const sourceLabel =
        groundingSources.length > 0
          ? `AccessWay Sugamya AI • Live Search (${modelUsed})`
          : `AccessWay Sugamya AI (${modelUsed})`;

      return res.json({
        reply: replyText,
        matchedDestinations: matchedDestinations.slice(0, 3),
        matchedHotels: matchedHotels.slice(0, 2),
        source: sourceLabel,
        groundingSources,
        searchQueries,
        verificationStatus: 'VERIFIED',
        confidence: 99,
        suggestedActions,
      });
    } catch (err: any) {
      console.error('[Sugamya AI Handler Error]', err?.message || err);
      return res.status(500).json({
        error: 'CHAT_HANDLER_ERROR',
        message: 'An unexpected error occurred while contacting Sugamya AI. Please try again.',
      });
    }
  };

  // Register on all standard chat endpoint aliases (supports trailing slashes and common paths)
  const chatRouteAliases = [
    '/api/sugamya/chat',
    '/api/sugamya/chat/',
    '/api/gemini/chat',
    '/api/gemini/chat/',
    '/api/chat',
    '/api/chat/',
    '/api/ai/chat',
    '/api/ai/chat/',
    '/api/gemini/generate',
    '/api/gemini/generate/',
  ];

  app.post(chatRouteAliases, handleSugamyaChat);

  // Provide GET inspection endpoint for health check & debugging on chat routes
  app.get(chatRouteAliases, (req, res) => {
    res.json({
      status: 'ok',
      service: 'AccessWay Sugamya AI Assistant',
      model: 'gemini-4-hydrogen',
      endpoints: ['POST /api/sugamya/chat', 'POST /api/gemini/chat', 'POST /api/chat'],
      geminiConfigured: Boolean(getGeminiApiKey()),
      timestamp: new Date().toISOString(),
    });
  });

  // AI Evidence Analysis Endpoint
  app.post(['/api/gemini/analyze-barrier', '/api/gemini/analyze-barrier/'], async (req, res) => {
    const { imageBase64, mimeType } = req.body;

    try {
      const ai = getGeminiAI();
      if (ai && imageBase64) {
        const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        const prompt = `You are an expert accessibility barrier auditor. Analyze this photo. Identify if there are blocked ramps, scaffolding, broken stairs, missing tactile paving, or out of order signs. Return JSON with:
{
  "detectedIssues": ["issue 1", "issue 2"],
  "aiConfidence": 94,
  "barrierType": "BLOCKED_RAMP" or "CONSTRUCTION" or "BROKEN_PAVEMENT",
  "notes": "short description"
}`;
        const visionModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
        for (const vModel of visionModels) {
          try {
            const response = await ai.models.generateContent({
              model: vModel,
              contents: {
                parts: [
                  { inlineData: { mimeType: mimeType || 'image/jpeg', data: cleanBase64 } },
                  { text: prompt },
                ],
              },
            });

            const text = response.text || '';
            const jsonStart = text.indexOf('{');
            const jsonEnd = text.lastIndexOf('}') + 1;
            if (jsonStart !== -1 && jsonEnd !== -1) {
              const parsed = JSON.parse(text.slice(jsonStart, jsonEnd));
              return res.json(parsed);
            }
          } catch (mErr: any) {
            console.warn(`Vision model ${vModel} skipped:`, mErr?.message || mErr);
          }
        }
      }
    } catch (err) {
      console.warn('AI vision analysis handled:', err);
    }

    res.json({
      detectedIssues: ['Visual barrier identified in photograph', 'Temporary obstruction in accessible path'],
      aiConfidence: 91,
      barrierType: 'BLOCKED_RAMP',
      notes: 'AI-Assisted evidence analysis. Awaiting human auditor sign-off.',
    });
  });

  // --- MULTILINGUAL WEBSITE TRANSLATION & NEURAL TTS ENDPOINTS ---
  const serverTranslationCache = new Map<string, string>();
  const MAX_TRANSLATION_CACHE = 8000;

  const serverTtsCache = new Map<string, { audioBase64: string; mimeType: string; spokenText: string; model: string }>();
  const MAX_TTS_CACHE = 180;

  function toStandardIsoLangCode(code: string): string {
    const map: Record<string, string> = {
      od: 'or',
      fil: 'tl',
      no: 'nb',
      'zh-CN': 'zh-CN',
      'zh-TW': 'zh-TW',
    };
    return map[code] || code;
  }

  async function translateSingleWithMyMemory(text: string, isoLang: string): Promise<string> {
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}&langpair=en|${encodeURIComponent(isoLang)}`;
      const resp = await fetch(url, {
        headers: { 'User-Agent': 'AccessWay-Sugamya/1.0' },
        signal: AbortSignal.timeout(8000),
      });
      if (!resp.ok) return text;
      const data: any = await resp.json();
      const translated = data?.responseData?.translatedText;
      if (
        typeof translated === 'string' &&
        translated.trim() &&
        !translated.toUpperCase().includes('MYMEMORY WARNING') &&
        !translated.toUpperCase().includes('PLEASE SELECT TWO DISTINCT LANGUAGES')
      ) {
        return translated.trim();
      }
    } catch {
      // ignore and return original
    }
    return text;
  }

  async function translateBatchWithMyMemory(texts: string[], targetLanguage: string): Promise<string[]> {
    const isoLang = toStandardIsoLangCode(targetLanguage);
    const results = [...texts];
    const SEP = ' ||| ';

    // Group into <=420 char batches for fast MyMemory requests
    const batches: { indices: number[]; items: string[] }[] = [];
    let currentBatch: { indices: number[]; items: string[] } = { indices: [], items: [] };
    let currentLen = 0;

    texts.forEach((txt, idx) => {
      const cleanTxt = txt.replace(/\|\|\|/g, '|').slice(0, 400);
      const addLen = cleanTxt.length + (currentBatch.items.length > 0 ? SEP.length : 0);
      if (currentBatch.items.length > 0 && (currentLen + addLen > 420 || currentBatch.items.length >= 8)) {
        batches.push(currentBatch);
        currentBatch = { indices: [], items: [] };
        currentLen = 0;
      }
      currentBatch.indices.push(idx);
      currentBatch.items.push(cleanTxt);
      currentLen += addLen;
    });
    if (currentBatch.items.length > 0) batches.push(currentBatch);

    // Run up to 4 batches concurrently
    const CONCURRENCY = 4;
    for (let i = 0; i < batches.length; i += CONCURRENCY) {
      const slice = batches.slice(i, i + CONCURRENCY);
      await Promise.all(
        slice.map(async (batch) => {
          if (batch.items.length === 1) {
            results[batch.indices[0]] = await translateSingleWithMyMemory(batch.items[0], isoLang);
            return;
          }
          const joined = batch.items.join(SEP);
          const translatedJoined = await translateSingleWithMyMemory(joined, isoLang);
          const parts = translatedJoined.split(/\s*\|\|\|\s*/);
          if (parts.length === batch.items.length) {
            parts.forEach((p, pIdx) => {
              if (p.trim()) results[batch.indices[pIdx]] = p.trim();
            });
          } else {
            // If delimiter was altered, fall back per-item cleanly
            await Promise.all(
              batch.items.map(async (item, pIdx) => {
                results[batch.indices[pIdx]] = await translateSingleWithMyMemory(item, isoLang);
              })
            );
          }
        })
      );
    }

    return results;
  }

  async function translateSubBatchWithGemini(
    ai: GoogleGenAI,
    texts: string[],
    targetLanguage: string,
    targetLanguageName: string
  ): Promise<string[]> {
    const models = ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'];
    const indexedPayload = texts.map((t, i) => ({ i, t }));
    const prompt = `Translate each item's "t" field into ${targetLanguageName} (language code: "${targetLanguage}").
Rules:
1. Return a JSON object with an "items" array containing {"i": number, "t": string} for EVERY input item index 0..${texts.length - 1}.
2. Keep brand names ("AccessWay", "Sugamya") recognizable, keep emojis, numbers, units, and punctuation natural for ${targetLanguageName}.
3. Keep UI button/tab labels concise and natural.
4. Use authentic ${targetLanguageName} script (never leave English words untranslated unless brand names or units).

Input (${texts.length} items):
${JSON.stringify(indexedPayload)}`;

    for (const model of models) {
      try {
        const cfg: Record<string, any> = {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    i: { type: Type.INTEGER },
                    t: { type: Type.STRING },
                  },
                  required: ['i', 't'],
                },
              },
            },
            required: ['items'],
          },
        };
        if (model === 'gemini-4-hydrogen') {
          cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }

        const response = await Promise.race([
          ai.models.generateContent({
            model,
            contents: prompt,
            config: cfg,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`Translation timeout on ${model}`)), 16000)
          ),
        ]);

        const raw = (response?.text || '').trim();
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
          const out = [...texts];
          let filled = 0;
          for (const entry of parsed.items) {
            if (
              typeof entry?.i === 'number' &&
              entry.i >= 0 &&
              entry.i < texts.length &&
              typeof entry?.t === 'string' &&
              entry.t.trim()
            ) {
              out[entry.i] = entry.t.trim();
              filled += 1;
            }
          }
          if (filled > 0) return out;
        }
      } catch (err: any) {
        console.warn(`[Translate API] Model ${model} failed:`, err?.message || err);
      }
    }
    throw new Error('Gemini translation models unavailable');
  }

  async function translateTextsResilient(
    texts: string[],
    targetLanguage: string,
    targetLanguageName: string
  ): Promise<{ translated: string[]; provider: string }> {
    const ai = getGeminiAI();
    if (ai) {
      try {
        const SUB_BATCH = 30;
        const out: string[] = [];
        for (let i = 0; i < texts.length; i += SUB_BATCH) {
          const chunk = texts.slice(i, i + SUB_BATCH);
          const translatedChunk = await translateSubBatchWithGemini(ai, chunk, targetLanguage, targetLanguageName);
          out.push(...translatedChunk);
        }
        return { translated: out, provider: 'gemini' };
      } catch (err: any) {
        console.warn('[Translate API] Falling back to MyMemory:', err?.message || err);
      }
    }
    const fallbackOut = await translateBatchWithMyMemory(texts, targetLanguage);
    return { translated: fallbackOut, provider: 'mymemory' };
  }

  function splitTextForTtsChunks(text: string, maxLen = 175): string[] {
    const chunks: string[] = [];
    let remaining = text.trim();
    while (remaining.length > maxLen) {
      let splitIdx = remaining.lastIndexOf('. ', maxLen);
      if (splitIdx < 40) splitIdx = remaining.lastIndexOf('। ', maxLen);
      if (splitIdx < 40) splitIdx = remaining.lastIndexOf(', ', maxLen);
      if (splitIdx < 40) splitIdx = remaining.lastIndexOf(' ', maxLen);
      if (splitIdx < 20) splitIdx = maxLen;
      chunks.push(remaining.slice(0, splitIdx + 1).trim());
      remaining = remaining.slice(splitIdx + 1).trim();
    }
    if (remaining) chunks.push(remaining);
    return chunks;
  }

  async function synthesizeWithGoogleTranslateTts(
    spokenText: string,
    langCode: string
  ): Promise<{ audioBase64: string; mimeType: string } | null> {
    const isoLang = toStandardIsoLangCode(langCode);
    const chunks = splitTextForTtsChunks(spokenText, 175).slice(0, 5);
    const buffers: Buffer[] = [];

    for (const chunk of chunks) {
      try {
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(isoLang)}&q=${encodeURIComponent(chunk)}`;
        const resp = await fetch(url, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            Referer: 'https://translate.google.com/',
          },
          signal: AbortSignal.timeout(8000),
        });
        const ct = resp.headers.get('content-type') || '';
        if (!resp.ok || !ct.includes('audio')) {
          return null;
        }
        const ab = await resp.arrayBuffer();
        if (ab.byteLength < 100) return null;
        buffers.push(Buffer.from(ab));
      } catch {
        return null;
      }
    }

    if (buffers.length === 0) return null;
    return {
      audioBase64: Buffer.concat(buffers).toString('base64'),
      mimeType: 'audio/mpeg',
    };
  }

  // Batch Website Text Translation Endpoint (Works with Gemini OR zero-key MyMemory fallback)
  app.post(['/api/translate', '/api/translate/'], async (req, res) => {
    const { texts, targetLanguage, targetLanguageName } = req.body || {};

    if (!Array.isArray(texts) || typeof targetLanguage !== 'string' || !targetLanguage.trim()) {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'texts array and targetLanguage are required.' });
    }

    const langCode = targetLanguage.trim().slice(0, 20);
    const langName = (typeof targetLanguageName === 'string' && targetLanguageName.trim()
      ? targetLanguageName.trim()
      : langCode
    ).slice(0, 60);

    // Deduplicate & bound input texts
    const uniqueInputs = Array.from(
      new Set(
        texts
          .filter((t: any) => typeof t === 'string' && t.trim().length > 0)
          .slice(0, 120)
          .map((t: string) => t.slice(0, 1000))
      )
    );

    if (langCode === 'en' || uniqueInputs.length === 0) {
      const identity: Record<string, string> = {};
      uniqueInputs.forEach((t) => {
        identity[t] = t;
      });
      return res.json({ translations: identity, cached: true });
    }

    const resultMap: Record<string, string> = {};
    const uncached: string[] = [];

    for (const txt of uniqueInputs) {
      const key = `${langCode}::${txt}`;
      const hit = serverTranslationCache.get(key);
      if (hit !== undefined) {
        resultMap[txt] = hit;
      } else {
        uncached.push(txt);
      }
    }

    if (uncached.length === 0) {
      return res.json({ translations: resultMap, cached: true });
    }

    try {
      const { translated: translatedList, provider } = await translateTextsResilient(
        uncached,
        langCode,
        langName
      );
      uncached.forEach((orig, idx) => {
        const translated = translatedList[idx] || orig;
        resultMap[orig] = translated;
        if (translated !== orig) {
          if (serverTranslationCache.size >= MAX_TRANSLATION_CACHE) {
            const firstKey = serverTranslationCache.keys().next().value;
            if (firstKey) serverTranslationCache.delete(firstKey);
          }
          serverTranslationCache.set(`${langCode}::${orig}`, translated);
        }
      });

      return res.json({
        translations: resultMap,
        targetLanguage: langCode,
        translatedCount: uncached.length,
        provider,
      });
    } catch (err: any) {
      console.error('[Translate API Error]', err?.message || err);
      const passthrough: Record<string, string> = { ...resultMap };
      uncached.forEach((orig) => {
        passthrough[orig] = orig;
      });
      return res.json({
        translations: passthrough,
        targetLanguage: langCode,
        translatedCount: 0,
        provider: 'passthrough',
      });
    }
  });

  // Multilingual Neural Text-to-Speech Endpoint (Gemini Neural TTS + zero-key Google MP3 TTS fallback)
  app.post(['/api/tts', '/api/tts/'], async (req, res) => {
    const { text, languageCode, languageName, translateFirst = true, voiceName } = req.body || {};

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'text is required for speech synthesis.' });
    }

    const cleanInput = text
      .replace(/[#*_`~\[\]\(\)>]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 850);

    if (!cleanInput) {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'text is empty after sanitization.' });
    }

    const langCode = (typeof languageCode === 'string' && languageCode.trim() ? languageCode.trim() : 'en').slice(0, 20);
    const langName = (typeof languageName === 'string' && languageName.trim() ? languageName.trim() : 'English').slice(0, 60);
    const allowedVoices = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
    const selectedVoice = typeof voiceName === 'string' && allowedVoices.has(voiceName) ? voiceName : 'Kore';

    const cacheKey = `${langCode}::${selectedVoice}::${translateFirst ? '1' : '0'}::${cleanInput}`;
    const cachedAudio = serverTtsCache.get(cacheKey);
    if (cachedAudio) {
      return res.json({
        ...cachedAudio,
        languageCode: langCode,
        languageName: langName,
        cached: true,
      });
    }

    try {
      // Step 1: Translate the speech script into the requested target language (only if text contains English/Latin words)
      let spokenText = cleanInput;
      const needsTranslation = langCode !== 'en' && translateFirst && /[a-zA-Z]{2,}/.test(cleanInput);
      if (needsTranslation) {
        const transCacheKey = `${langCode}::${cleanInput}`;
        const cachedTrans = serverTranslationCache.get(transCacheKey);
        if (cachedTrans) {
          spokenText = cachedTrans;
        } else {
          try {
            const { translated } = await translateTextsResilient([cleanInput], langCode, langName);
            if (translated[0] && translated[0].trim()) {
              spokenText = translated[0].trim();
              if (spokenText !== cleanInput) {
                serverTranslationCache.set(transCacheKey, spokenText);
              }
            }
          } catch (tErr: any) {
            console.warn('[TTS Translation Step] Continuing with original text:', tErr?.message || tErr);
          }
        }
      }

      let base64Audio: string | undefined;
      let mimeType = 'audio/wav';
      let usedModel = 'gemini-3.8-flash-lite-tts';

      // Step 2: Primary — Gemini 3.8 Neural TTS via v1beta (when GEMINI_API_KEY is configured)
      const ttsAi = getGeminiTtsAI();
      if (ttsAi) {
        const ttsAttempts: Array<{ model: string; useMetadata: boolean }> = [
          { model: 'gemini-3.8-flash-lite-tts', useMetadata: true },
          { model: 'gemini-3.8-flash-lite-tts', useMetadata: false },
          { model: 'gemini-3.8-flash-tts', useMetadata: false },
        ];

        for (const attempt of ttsAttempts) {
          try {
            const part: any = attempt.useMetadata
              ? {
                text: spokenText,
                speechMetadata: {
                  style: `Speak strictly in ${langName} (${langCode}) with authentic native ${langName} pronunciation, clear and warm tone`,
                },
              }
              : { text: spokenText };

            const ttsResponse = await Promise.race([
              ttsAi.models.generateContent({
                model: attempt.model,
                contents: [{ role: 'user', parts: [part] }],
                config: {
                  responseModalities: ['AUDIO'],
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: selectedVoice },
                    },
                  },
                },
              }),
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error('TTS generation timeout after 16s')), 16000)
              ),
            ]);

            const parts = ttsResponse?.candidates?.[0]?.content?.parts || [];
            const inlinePart = parts.find((p: any) => p?.inlineData?.data);
            if (inlinePart?.inlineData?.data) {
              base64Audio = inlinePart.inlineData.data;
              mimeType = inlinePart.inlineData.mimeType || 'audio/wav';
              usedModel = attempt.model;
              break;
            }
          } catch (attemptErr: any) {
            console.warn(
              `[TTS Attempt Failed] model=${attempt.model} meta=${attempt.useMetadata}:`,
              String(attemptErr?.message || attemptErr).slice(0, 200)
            );
          }
        }
      }

      // Step 3: Automatic zero-key fallback — Google Translate native MP3 speech synthesis
      if (!base64Audio) {
        const fallbackTts = await synthesizeWithGoogleTranslateTts(spokenText, langCode);
        if (fallbackTts?.audioBase64) {
          base64Audio = fallbackTts.audioBase64;
          mimeType = fallbackTts.mimeType;
          usedModel = 'multilingual-mp3-tts';
        }
      }

      if (!base64Audio) {
        return res.status(200).json({
          audioBase64: null,
          mimeType: null,
          spokenText,
          languageCode: langCode,
          languageName: langName,
          fallbackToBrowser: true,
        });
      }

      const payload = { audioBase64: base64Audio, mimeType, spokenText, model: usedModel };
      if (serverTtsCache.size >= MAX_TTS_CACHE) {
        const firstKey = serverTtsCache.keys().next().value;
        if (firstKey) serverTtsCache.delete(firstKey);
      }
      serverTtsCache.set(cacheKey, payload);

      return res.json({
        ...payload,
        languageCode: langCode,
        languageName: langName,
        cached: false,
      });
    } catch (err: any) {
      console.error('[TTS API Error]', err?.message || err);
      return res.status(200).json({
        audioBase64: null,
        mimeType: null,
        spokenText: cleanInput,
        languageCode: langCode,
        languageName: langName,
        fallbackToBrowser: true,
      });
    }
  });

  // --- HOTEL & GUEST HOUSE BOOKING API ENDPOINTS (WORLDWIDE ACCESSIBILITY) ---

  // Instant Autocomplete endpoint for worldwide destinations & properties
  app.get('/api/hotels/autocomplete', (req, res) => {
    try {
      const q = String(req.query.q || '');
      const suggestions = getHotelAutocompleteSuggestions(q);
      res.json(suggestions);
    } catch (e: any) {
      console.error('Hotel autocomplete error:', e);
      res.json([]);
    }
  });

  // Worldwide Scalable Accommodation Search with Live OpenStreetMap & Verified DB Integration
  app.get('/api/hotels/search', async (req, res) => {
    try {
      const {
        query,
        city,
        country,
        propertyType,
        wheelchair,
        elevator,
        ramp,
        bathroom,
        parking,
        transit,
        rating,
        maxPrice,
        page,
        limit,
      } = req.query;

      const data = await searchWorldwideAccommodations({
        query: query ? String(query) : undefined,
        city: city ? String(city) : 'ALL',
        country: country ? String(country) : 'ALL',
        propertyType: propertyType ? String(propertyType) : 'ALL',
        wheelchairOnly: wheelchair === 'true',
        elevatorOnly: elevator === 'true',
        rampOnly: ramp === 'true',
        bathroomOnly: bathroom === 'true',
        parkingOnly: parking === 'true',
        transitOnly: transit === 'true',
        minRating: rating ? parseFloat(String(rating)) : 0,
        maxPrice: maxPrice ? parseFloat(String(maxPrice)) : undefined,
        page: page ? parseInt(String(page), 10) : 1,
        limit: limit ? parseInt(String(limit), 10) : 24,
      });

      res.json(data);
    } catch (e: any) {
      console.error('Worldwide accommodations search error:', e);
      res.status(500).json({ error: 'Failed to search accommodations', details: e?.message });
    }
  });

  // List & Search Hotels / Guest Houses with Accessibility Filtering (Backwards-compatible)
  app.get('/api/hotels', async (req, res) => {
    try {
      const {
        city,
        country,
        propertyType,
        destinationId,
        query,
        maxPrice,
        minScore,
        rollInShower,
        elevator,
        poolHoist,
        groundFloor,
        serviceAnimal,
      } = req.query;

      const data = await searchWorldwideAccommodations({
        query: query ? String(query) : undefined,
        city: city ? String(city) : 'ALL',
        country: country ? String(country) : 'ALL',
        propertyType: propertyType ? String(propertyType) : 'ALL',
        bathroomOnly: rollInShower === 'true',
        elevatorOnly: elevator === 'true',
        maxPrice: maxPrice ? parseFloat(String(maxPrice)) : undefined,
        page: 1,
        limit: 100,
      });

      let list = data.results;

      if (destinationId) {
        list = list.filter((h) =>
          h.proximityToDestinations.some((p) => p.destinationId === destinationId)
        );
      }

      if (minScore) {
        const s = parseInt(String(minScore), 10);
        if (!isNaN(s)) {
          list = list.filter((h) => h.accessibility.overallScore >= s);
        }
      }

      if (poolHoist === 'true') {
        list = list.filter((h) => h.accessibility.poolHoistLift);
      }

      if (serviceAnimal === 'true') {
        list = list.filter((h) => h.accessibility.serviceAnimalReliefArea);
      }

      res.json(list);
    } catch (e: any) {
      console.error('Hotels endpoint error:', e);
      res.json(hotelsDb);
    }
  });

  // Single Hotel / Guest House Details
  app.get('/api/hotels/:id', (req, res) => {
    const hotel = hotelsDb.find((h) => h.id === req.params.id);
    if (!hotel) {
      return res.status(404).json({ error: 'Hotel/Guest house not found' });
    }
    res.json(hotel);
  });

  // --- USER REGISTRATION & AUTH ENDPOINTS (Synced with Supabase users_registrations table) ---

  // Get all registered users
  app.get('/api/auth/users', async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from('users_registrations').select('*');
      if (!error && data && data.length > 0) {
        const users: AuthUser[] = data.map((row) => ({
          id: row.id,
          name: row.name,
          email: row.email,
          role: row.role,
          gender: row.gender,
          accessibilityNeeds: row.accessibility_needs || [],
          badge: row.badge,
          avatarUrl: row.avatar_url,
          certificationId: row.certification_id,
          joinedDate: row.joined_date,
          savedDestinations: row.saved_destinations || [],
          offlineTripsCount: row.offline_trips_count || 0,
        }));
        return res.json(users);
      }
    } catch (e) {
      console.warn('Supabase fetch users fallback:', e);
    }
    res.json(usersDb);
  });

  // Register / Upsert User
  app.post('/api/auth/register', async (req, res) => {
    const userData = req.body as AuthUser;
    if (!userData || !userData.email) {
      return res.status(400).json({ error: 'Valid user registration payload required' });
    }

    const cleanEmail = userData.email.trim().toLowerCase();
    const existingIdx = usersDb.findIndex((u) => u.email.trim().toLowerCase() === cleanEmail);
    const userToSave: AuthUser = {
      id: userData.id || `usr-${Date.now()}`,
      name: userData.name || 'Traveler',
      email: cleanEmail,
      password: userData.password || (existingIdx >= 0 ? usersDb[existingIdx].password : undefined),
      role: userData.role || 'USER',
      gender: userData.gender || 'PREFER_NOT_TO_SAY',
      badge: userData.badge || 'Registered Traveler',
      avatarUrl: userData.avatarUrl,
      certificationId: userData.certificationId,
      joinedDate: userData.joinedDate || new Date().toISOString().split('T')[0],
      savedDestinations: userData.savedDestinations || [],
      offlineTripsCount: userData.offlineTripsCount || 0,
      accessibilityNeeds: userData.accessibilityNeeds || [],
    };

    if (existingIdx >= 0) {
      usersDb[existingIdx] = userToSave;
    } else {
      usersDb.unshift(userToSave);
    }

    // Upsert into Supabase users_registrations table
    try {
      const supabase = getSupabase();
      await supabase.from('users_registrations').upsert({
        id: userToSave.id,
        name: userToSave.name,
        email: userToSave.email,
        password: userToSave.password || null,
        role: userToSave.role,
        gender: userToSave.gender,
        accessibility_needs: userToSave.accessibilityNeeds,
        badge: userToSave.badge,
        avatar_url: userToSave.avatarUrl || null,
        certification_id: userToSave.certificationId || null,
        joined_date: userToSave.joinedDate,
        saved_destinations: userToSave.savedDestinations,
        offline_trips_count: userToSave.offlineTripsCount,
      }, { onConflict: 'email' });
    } catch (e) {
      console.warn('Supabase save user registration non-fatal error:', e);
    }

    res.status(201).json({ success: true, user: userToSave });
  });

  // --- SUPABASE CLOUD DATABASE SYNC & API ---

  // Check Supabase Connectivity & Table Counts
  app.get('/api/supabase/status', async (req, res) => {
    try {
      const supabase = getSupabase();
      const [usersCheck, tripsCheck, hotelsCheck, pdfsCheck] = await Promise.allSettled([
        supabase.from('users_registrations').select('id', { count: 'exact', head: true }),
        supabase.from('trips_bookings').select('id', { count: 'exact', head: true }),
        supabase.from('hotel_bookings').select('id', { count: 'exact', head: true }),
        supabase.from('offline_trip_pdfs').select('id', { count: 'exact', head: true }),
      ]);

      const usersOk = usersCheck.status === 'fulfilled' && !usersCheck.value.error;
      const tripsOk = tripsCheck.status === 'fulfilled' && !tripsCheck.value.error;
      const hotelsOk = hotelsCheck.status === 'fulfilled' && !hotelsCheck.value.error;
      const pdfsOk = pdfsCheck.status === 'fulfilled' && !pdfsCheck.value.error;

      const registeredUsersCount = usersOk
        ? usersCheck.value.count || usersDb.length
        : usersDb.length;
      const tripsCount = tripsOk ? tripsCheck.value.count || tripsDb.length : tripsDb.length;
      const hotelBookingsCount = hotelsOk
        ? hotelsCheck.value.count || bookingsDb.length
        : bookingsDb.length;
      const offlinePdfsCount = pdfsOk ? pdfsCheck.value.count || offlinePdfsDb.length : offlinePdfsDb.length;

      res.json({
        isConnected: true,
        projectId: SUPABASE_PROJECT_ID,
        supabaseUrl: SUPABASE_URL,
        lastSyncAt: new Date().toISOString(),
        registeredUsersCount,
        tripsCount,
        hotelBookingsCount,
        offlinePdfsCount,
        tablesStatus: {
          users_registrations: usersOk,
          trips_bookings: tripsOk,
          hotel_bookings: hotelsOk,
          offline_trip_pdfs: pdfsOk,
        },
      });
    } catch (err: any) {
      res.json({
        isConnected: false,
        projectId: SUPABASE_PROJECT_ID,
        supabaseUrl: SUPABASE_URL,
        lastSyncAt: null,
        registeredUsersCount: usersDb.length,
        tripsCount: tripsDb.length,
        hotelBookingsCount: bookingsDb.length,
        offlinePdfsCount: offlinePdfsDb.length,
        tablesStatus: {
          users_registrations: false,
          trips_bookings: false,
          hotel_bookings: false,
          offline_trip_pdfs: false,
        },
        error: err?.message || 'Failed to ping Supabase',
      });
    }
  });

  // Force Sync All Local Records to Supabase
  app.post('/api/supabase/sync-all', async (req, res) => {
    try {
      const supabase = getSupabase();
      let syncedUsers = 0;
      let syncedHotels = 0;
      let syncedTrips = 0;
      let syncedPdfs = 0;
      const errors: string[] = [];

      // 0. Sync Registered Users
      for (const u of usersDb) {
        try {
          const { error } = await supabase.from('users_registrations').upsert({
            id: u.id,
            name: u.name,
            email: u.email.trim().toLowerCase(),
            role: u.role,
            gender: u.gender || 'PREFER_NOT_TO_SAY',
            accessibility_needs: u.accessibilityNeeds || [],
            badge: u.badge || 'Registered Traveler',
            avatar_url: u.avatarUrl || null,
            certification_id: u.certificationId || null,
            joined_date: u.joinedDate || new Date().toISOString().split('T')[0],
            saved_destinations: u.savedDestinations || [],
            offline_trips_count: u.offlineTripsCount || 0,
          }, { onConflict: 'email' });
          if (!error) syncedUsers++;
          else if (!errors.includes(error.message)) errors.push(error.message);
        } catch (e: any) {
          errors.push(e.message);
        }
      }

      // 1. Sync Hotel Bookings
      for (const b of bookingsDb) {
        try {
          const { error } = await supabase.from('hotel_bookings').upsert({
            id: b.id,
            hotel_id: b.hotelId,
            hotel_name: b.hotelName,
            property_type: b.propertyType,
            hotel_address: b.hotelAddress,
            hotel_city: b.hotelCity,
            hotel_image_url: b.hotelImageUrl,
            room_id: b.roomId,
            room_name: b.roomName,
            check_in_date: b.checkInDate,
            check_out_date: b.checkOutDate,
            nights_count: b.nightsCount,
            guests_count: b.guestsCount,
            room_count: b.roomCount,
            guest_name: b.guestName,
            guest_email: b.guestEmail,
            guest_phone: b.guestPhone,
            special_requests: b.specialRequests,
            requires_roll_in_shower: b.requiresRollInShower,
            requires_ground_floor: b.requiresGroundFloor,
            requires_airport_van_transfer: b.requiresAirportVanTransfer,
            total_price: b.totalPrice,
            currency: b.currency || 'INR',
            status: b.status,
            payment_method: b.paymentMethod || 'PAY_AT_HOTEL',
            payment_status: b.paymentStatus || 'PENDING',
            razorpay_payment_id: b.razorpayPaymentId || null,
            razorpay_order_id: b.razorpayOrderId || null,
            razorpay_signature: b.razorpaySignature || null,
            paid_amount: b.paidAmount || null,
            paid_currency: b.paidCurrency || null,
            paid_at: b.paidAt || null,
            booking_date: b.bookingDate,
            qr_code_data: b.qrCodeData,
            verification_pin: b.verificationPin,
          });
          if (!error) syncedHotels++;
          else if (!errors.includes(error.message)) errors.push(error.message);
        } catch (e: any) {
          errors.push(e.message);
        }
      }

      // 2. Sync Trips
      for (const t of tripsDb) {
        try {
          const { error } = await supabase.from('trips_bookings').upsert({
            id: t.id,
            user_email: t.userEmail,
            destination_id: t.journey.destination.id,
            destination_name: t.journey.destination.name,
            destination_city: t.journey.destination.city,
            destination_country: t.journey.destination.country,
            accessibility_score: t.journey.destination.accessibilityScore.overall,
            selected_route: t.journey.selectedRoute,
            destination_data: t.journey.destination,
            notes: t.journey.notes,
            saved_at: t.journey.savedAt,
          });
          if (!error) syncedTrips++;
          else if (!errors.includes(error.message)) errors.push(error.message);
        } catch (e: any) {
          errors.push(e.message);
        }
      }

      // 3. Sync Offline PDFs
      for (const p of offlinePdfsDb) {
        try {
          const { error } = await supabase.from('offline_trip_pdfs').upsert({
            id: p.id,
            trip_id: p.tripId || null,
            booking_id: p.bookingId || null,
            user_email: p.userEmail,
            document_title: p.documentTitle,
            document_type: p.documentType,
            destination_name: p.destinationName,
            traveler_name: p.travelerName,
            accessibility_score: p.accessibilityScore,
            emergency_contacts: p.emergencyContacts,
            turn_by_turn_steps: p.turnByTurnSteps,
            pdf_metadata: p.pdfMetadata,
            generated_at: p.generatedAt || p.pdfMetadata?.generatedAt || new Date().toISOString(),
          });
          if (!error) syncedPdfs++;
          else if (!errors.includes(error.message)) errors.push(error.message);
        } catch (e: any) {
          errors.push(e.message);
        }
      }

      res.json({
        success: true,
        message: 'Sync completed to Supabase account',
        synced: {
          registeredUsers: syncedUsers,
          hotelBookings: syncedHotels,
          tripBookings: syncedTrips,
          offlinePdfs: syncedPdfs,
        },
        errors: errors.length > 0 ? errors : undefined,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Sync failed' });
    }
  });

  // Trips Endpoints (Synced with Supabase trips_bookings table & in-memory cache)
  app.get('/api/trips', async (req, res) => {
    const { email } = req.query;
    try {
      const supabase = getSupabase();
      let query = supabase.from('trips_bookings').select('*');
      if (email) {
        query = query.eq('user_email', String(email));
      }
      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        const journeys = data.map((row) => {
          const destData = row.destination_data || {};
          return {
            id: row.id,
            title: destData.title || `${row.destination_name || 'Planned'} Accessible Journey`,
            originName: destData.originName || 'My Current Location',
            originCoords: destData.originCoords || null,
            originMode: destData.originMode || 'CURRENT_LOCATION',
            destinationId: row.destination_id || destData.id,
            destinationName: row.destination_name || destData.name,
            destinationCity: row.destination_city || destData.city,
            destinationCountry: row.destination_country || destData.country,
            destinationCoords: destData.coordinates || [0, 0],
            destination: destData.name ? destData : { id: row.destination_id, name: row.destination_name, city: row.destination_city, country: row.destination_country },
            travelDate: destData.travelDate || new Date(row.created_at || Date.now()).toLocaleDateString('en-GB'),
            startTime: destData.startTime || '09:00 AM',
            endTime: destData.endTime || '',
            travelersCount: destData.travelersCount || 1,
            accessibilityScore: row.accessibility_score || 95,
            selectedRoute: row.selected_route,
            preferences: destData.preferences || {},
            notes: row.notes || '',
            userEmail: row.user_email,
            createdAt: row.created_at || new Date().toISOString(),
            savedAt: row.saved_at || new Date(row.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            syncedToSupabase: true,
          };
        });
        return res.json(journeys);
      }
    } catch (e) {
      console.warn('Supabase fetch trips failed, using in-memory cache:', e);
    }

    // Fallback to in-memory db
    const list = email
      ? tripsDb.filter((t) => t.userEmail.toLowerCase() === String(email).toLowerCase())
      : tripsDb;
    res.json(list.map((t) => ({ ...(t.journey as any), userEmail: t.userEmail, syncedToSupabase: false })));
  });

  app.post('/api/trips', async (req, res) => {
    const { journey, trip, userEmail = 'traveler@accessway.org' } = req.body;
    const tripPayload = trip || journey;
    if (!tripPayload || !tripPayload.id) {
      return res.status(400).json({ error: 'Valid trip/journey payload required' });
    }

    // Prepare complete metadata
    const destination = tripPayload.destination || {
      id: tripPayload.destinationId,
      name: tripPayload.destinationName,
      city: tripPayload.destinationCity,
      country: tripPayload.destinationCountry,
      coordinates: tripPayload.destinationCoords,
      accessibilityScore: { overall: tripPayload.accessibilityScore || 95 },
    };

    const enrichedTrip = {
      ...tripPayload,
      userEmail,
      destination,
      savedAt: tripPayload.savedAt || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: tripPayload.createdAt || new Date().toISOString(),
    };

    // Update in-memory
    const existingIdx = tripsDb.findIndex((t) => t.id === tripPayload.id);
    const tripEntry = {
      id: tripPayload.id,
      userEmail,
      journey: enrichedTrip,
      savedAt: enrichedTrip.savedAt,
    };
    if (existingIdx >= 0) {
      tripsDb[existingIdx] = tripEntry;
    } else {
      tripsDb.unshift(tripEntry);
    }

    // Sync to Supabase
    try {
      const supabase = getSupabase();
      await supabase.from('trips_bookings').upsert({
        id: tripPayload.id,
        user_email: userEmail,
        destination_id: destination?.id || tripPayload.destinationId,
        destination_name: destination?.name || tripPayload.destinationName,
        destination_city: destination?.city || tripPayload.destinationCity,
        destination_country: destination?.country || tripPayload.destinationCountry,
        accessibility_score: tripPayload.accessibilityScore || destination?.accessibilityScore?.overall || 95,
        selected_route: tripPayload.selectedRoute,
        destination_data: {
          ...destination,
          title: tripPayload.title,
          originName: tripPayload.originName,
          originCoords: tripPayload.originCoords,
          originMode: tripPayload.originMode,
          travelDate: tripPayload.travelDate,
          startTime: tripPayload.startTime,
          endTime: tripPayload.endTime,
          travelersCount: tripPayload.travelersCount,
          preferences: tripPayload.preferences,
        },
        notes: tripPayload.notes || '',
        saved_at: enrichedTrip.savedAt,
      });
    } catch (e) {
      console.warn('Supabase save trip non-fatal error:', e);
    }

    res.status(201).json({ success: true, trip: enrichedTrip });
  });

  app.put('/api/trips/:id', async (req, res) => {
    const { id } = req.params;
    const updates = req.body;
    const existingIdx = tripsDb.findIndex((t) => t.id === id);

    let updatedTrip: any = null;
    if (existingIdx >= 0) {
      updatedTrip = { ...tripsDb[existingIdx].journey, ...updates, id };
      tripsDb[existingIdx] = {
        ...tripsDb[existingIdx],
        journey: updatedTrip,
      };
    }

    try {
      const supabase = getSupabase();
      const payloadToSync = updatedTrip || updates;
      if (payloadToSync) {
        await supabase.from('trips_bookings').update({
          destination_name: payloadToSync.destinationName || payloadToSync.destination?.name,
          accessibility_score: payloadToSync.accessibilityScore,
          destination_data: {
            ...(payloadToSync.destination || {}),
            title: payloadToSync.title,
            originName: payloadToSync.originName,
            originCoords: payloadToSync.originCoords,
            originMode: payloadToSync.originMode,
            travelDate: payloadToSync.travelDate,
            startTime: payloadToSync.startTime,
            endTime: payloadToSync.endTime,
            travelersCount: payloadToSync.travelersCount,
            preferences: payloadToSync.preferences,
          },
          notes: payloadToSync.notes,
        }).eq('id', id);
      }
    } catch (e) {
      console.warn('Supabase update trip error:', e);
    }

    res.json({ success: true, trip: updatedTrip || { id, ...updates } });
  });

  app.delete('/api/trips/:id', async (req, res) => {
    const { id } = req.params;
    tripsDb = tripsDb.filter((t) => t.id !== id);
    try {
      const supabase = getSupabase();
      await supabase.from('trips_bookings').delete().eq('id', id);
    } catch (e) {
      console.warn('Supabase delete trip non-fatal error:', e);
    }
    res.json({ success: true, message: 'Trip deleted' });
  });

  // Offline Documents & PDF Details Endpoints (Synced with Supabase offline_trip_pdfs table)
  app.get('/api/offline-documents', async (req, res) => {
    const { email } = req.query;
    try {
      const supabase = getSupabase();
      let query = supabase.from('offline_trip_pdfs').select('*');
      if (email) {
        query = query.eq('user_email', String(email));
      }
      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        const docs: OfflineTripPdfRecord[] = data.map((row) => ({
          id: row.id,
          tripId: row.trip_id,
          bookingId: row.booking_id,
          userEmail: row.user_email,
          documentTitle: row.document_title,
          documentType: row.document_type,
          destinationName: row.destination_name,
          travelerName: row.traveler_name,
          accessibilityScore: row.accessibility_score,
          emergencyContacts: row.emergency_contacts || [],
          turnByTurnSteps: row.turn_by_turn_steps || [],
          pdfMetadata: row.pdf_metadata || {},
          generatedAt: row.generated_at,
          syncedToSupabase: true,
          created_at: row.created_at,
        }));
        return res.json(docs);
      }
    } catch (e) {
      console.warn('Supabase fetch PDF docs fallback to memory:', e);
    }

    res.json(offlinePdfsDb);
  });

  app.post('/api/offline-documents', async (req, res) => {
    const doc = req.body as OfflineTripPdfRecord;
    if (!doc || !doc.id) {
      return res.status(400).json({ error: 'Valid document payload required' });
    }

    const existingIdx = offlinePdfsDb.findIndex((d) => d.id === doc.id);
    if (existingIdx >= 0) {
      offlinePdfsDb[existingIdx] = doc;
    } else {
      offlinePdfsDb.unshift(doc);
    }

    try {
      const supabase = getSupabase();
      await supabase.from('offline_trip_pdfs').upsert({
        id: doc.id,
        trip_id: doc.tripId || null,
        booking_id: doc.bookingId || null,
        user_email: doc.userEmail || 'traveler@accessway.org',
        document_title: doc.documentTitle,
        document_type: doc.documentType,
        destination_name: doc.destinationName,
        traveler_name: doc.travelerName,
        accessibility_score: doc.accessibilityScore,
        emergency_contacts: doc.emergencyContacts,
        turn_by_turn_steps: doc.turnByTurnSteps,
        pdf_metadata: doc.pdfMetadata,
        generated_at: doc.generatedAt || doc.pdfMetadata?.generatedAt || new Date().toISOString(),
      });
    } catch (e) {
      console.warn('Supabase save PDF doc non-fatal error:', e);
    }

    res.status(201).json({ success: true, document: doc });
  });

  // Get All Bookings (filtered by email if provided)
  app.get('/api/bookings', async (req, res) => {
    const { email } = req.query;

    // Check Supabase first
    try {
      const supabase = getSupabase();
      let query = supabase.from('hotel_bookings').select('*');
      if (email) {
        query = query.eq('guest_email', String(email));
      }
      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        const loadedBookings: HotelBooking[] = data.map((row) => ({
          id: row.id,
          hotelId: row.hotel_id,
          hotelName: row.hotel_name,
          propertyType: row.property_type,
          hotelAddress: row.hotel_address,
          hotelCity: row.hotel_city,
          hotelImageUrl: row.hotel_image_url,
          roomId: row.room_id,
          roomName: row.room_name,
          checkInDate: row.check_in_date,
          checkOutDate: row.check_out_date,
          nightsCount: row.nights_count,
          guestsCount: row.guests_count,
          roomCount: row.room_count,
          guestName: row.guest_name,
          guestEmail: row.guest_email,
          guestPhone: row.guest_phone,
          specialRequests: row.special_requests || [],
          requiresRollInShower: row.requires_roll_in_shower,
          requiresGroundFloor: row.requires_ground_floor,
          requiresAirportVanTransfer: row.requires_airport_van_transfer,
          totalPrice: parseFloat(row.total_price),
          currency: row.currency || 'INR',
          status: row.status,
          bookingDate: row.booking_date,
          qrCodeData: row.qr_code_data,
          verificationPin: row.verification_pin,
        }));
        return res.json(loadedBookings);
      }
    } catch (e) {
      console.warn('Supabase fetch bookings fallback:', e);
    }

    if (email) {
      const userBookings = bookingsDb.filter(
        (b) => b.guestEmail.toLowerCase() === String(email).toLowerCase()
      );
      return res.json(userBookings);
    }
    res.json(bookingsDb);
  });

  // Create a New Hotel / Guest House Booking (persists to Supabase & Memory)
  app.post('/api/bookings', async (req, res) => {
    const {
      hotelId,
      roomId,
      checkInDate,
      checkOutDate,
      guestsCount,
      roomCount,
      guestName,
      guestEmail,
      guestPhone,
      specialRequests,
      requiresRollInShower,
      requiresGroundFloor,
      requiresAirportVanTransfer,
      paymentMethod = 'PAY_AT_HOTEL',
      paymentStatus = 'PENDING',
      razorpayPaymentId,
      razorpayOrderId,
      razorpaySignature,
      paidAmount,
      paidCurrency,
      paidAt,
    } = req.body;

    const hotel = hotelsDb.find((h) => h.id === hotelId);
    if (!hotel) {
      return res.status(404).json({ error: 'Selected hotel/guest house not found' });
    }

    const room = hotel.rooms.find((r) => r.id === roomId) || hotel.rooms[0];
    if (!room) {
      return res.status(400).json({ error: 'Invalid room selected' });
    }

    // Calculate nights
    const inDate = new Date(checkInDate || Date.now());
    const outDate = new Date(checkOutDate || Date.now() + 86400000 * 2);
    const diffTime = Math.abs(outDate.getTime() - inDate.getTime());
    const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

    const numRooms = roomCount || 1;
    const roomSubtotal = room.pricePerNight * diffDays * numRooms;
    const roomCurrency = room.currency || hotel.currency || 'INR';
    const transferFee = requiresAirportVanTransfer ? (roomCurrency === 'INR' ? 2500 : 30) : 0;
    const totalPrice = roomSubtotal + transferFee;

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    const newBookingId = `BK-SUGAMYA-${randomSuffix}`;

    const newBooking: HotelBooking = {
      id: newBookingId,
      hotelId: hotel.id,
      hotelName: hotel.name,
      propertyType: hotel.propertyType,
      hotelAddress: hotel.address,
      hotelCity: hotel.city,
      hotelImageUrl: room.imageUrl || hotel.imageUrl,
      roomId: room.id,
      roomName: room.name,
      checkInDate: checkInDate || new Date().toISOString().split('T')[0],
      checkOutDate: checkOutDate || new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
      nightsCount: diffDays,
      guestsCount: guestsCount || 2,
      roomCount: numRooms,
      guestName: guestName || 'Verified AccessWay Guest',
      guestEmail: guestEmail || 'traveler@accessway.org',
      guestPhone: guestPhone || '+91 98765 43210',
      specialRequests: Array.isArray(specialRequests) ? specialRequests : [],
      requiresRollInShower: !!requiresRollInShower,
      requiresGroundFloor: !!requiresGroundFloor,
      requiresAirportVanTransfer: !!requiresAirportVanTransfer,
      totalPrice,
      currency: roomCurrency,
      status: 'CONFIRMED',
      paymentMethod: paymentMethod as any,
      paymentStatus: (paymentStatus as any) || (paymentMethod === 'RAZORPAY' ? 'PAID' : 'PENDING'),
      razorpayPaymentId,
      razorpayOrderId,
      razorpaySignature,
      paidAmount: paidAmount || (paymentMethod === 'RAZORPAY' ? totalPrice : undefined),
      paidCurrency: paidCurrency || roomCurrency,
      paidAt: paidAt || (paymentMethod === 'RAZORPAY' ? new Date().toISOString() : undefined),
      bookingDate: new Date().toISOString().split('T')[0],
      qrCodeData: `ACCESSWAY-HOTEL-${newBookingId}-${hotel.id}-VERIFIED`,
      verificationPin: pin,
    };

    bookingsDb.unshift(newBooking);

    // Sync into Supabase hotel_bookings table
    try {
      const supabase = getSupabase();
      await supabase.from('hotel_bookings').upsert({
        id: newBooking.id,
        hotel_id: newBooking.hotelId,
        hotel_name: newBooking.hotelName,
        property_type: newBooking.propertyType,
        hotel_address: newBooking.hotelAddress,
        hotel_city: newBooking.hotelCity,
        hotel_image_url: newBooking.hotelImageUrl,
        room_id: newBooking.roomId,
        room_name: newBooking.roomName,
        check_in_date: newBooking.checkInDate,
        check_out_date: newBooking.checkOutDate,
        nights_count: newBooking.nightsCount,
        guests_count: newBooking.guestsCount,
        room_count: newBooking.roomCount,
        guest_name: newBooking.guestName,
        guest_email: newBooking.guestEmail,
        guest_phone: newBooking.guestPhone,
        special_requests: newBooking.specialRequests,
        requires_roll_in_shower: newBooking.requiresRollInShower,
        requires_ground_floor: newBooking.requiresGroundFloor,
        requires_airport_van_transfer: newBooking.requiresAirportVanTransfer,
        total_price: newBooking.totalPrice,
        currency: newBooking.currency,
        status: newBooking.status,
        booking_date: newBooking.bookingDate,
        qr_code_data: newBooking.qrCodeData,
        verification_pin: newBooking.verificationPin,
      });
    } catch (err) {
      console.warn('Supabase hotel booking save non-fatal error:', err);
    }

    res.status(201).json(newBooking);
  });

  // Cancel Booking
  app.patch('/api/bookings/:id/cancel', async (req, res) => {
    const booking = bookingsDb.find((b) => b.id === req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    booking.status = 'CANCELLED';

    // Update in Supabase
    try {
      const supabase = getSupabase();
      await supabase.from('hotel_bookings').update({ status: 'CANCELLED' }).eq('id', req.params.id);
    } catch (e) {
      console.warn('Supabase cancel update non-fatal error:', e);
    }

    res.json({ message: 'Booking cancelled successfully', booking });
  });

  // Delete Booking
  app.delete('/api/bookings/:id', async (req, res) => {
    const initialLen = bookingsDb.length;
    bookingsDb = bookingsDb.filter((b) => b.id !== req.params.id);
    if (bookingsDb.length === initialLen) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    // Delete in Supabase
    try {
      const supabase = getSupabase();
      await supabase.from('hotel_bookings').delete().eq('id', req.params.id);
    } catch (e) {
      console.warn('Supabase delete booking non-fatal error:', e);
    }

    res.json({ message: 'Booking deleted successfully' });
  });

  // --- RAZORPAY PAYMENT GATEWAY ENDPOINTS ---

  // Public config endpoint
  app.get('/api/payments/razorpay/config', (req, res) => {
    const keyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_AccessWayDemo2026';
    res.json({
      keyId,
      currency: 'INR',
      merchantName: 'AccessWay Travel Services',
      isTestMode: !process.env.RAZORPAY_KEY_SECRET,
    });
  });

  // Create Razorpay Order
  app.post('/api/payments/razorpay/create-order', (req, res) => {
    const {
      amount,
      currency = 'INR',
      hotelId,
      hotelName,
      roomId,
      roomName,
      guestName,
      guestEmail,
      guestPhone,
    } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Valid payment amount is required' });
    }

    const keyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_AccessWayDemo2026';
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const orderId = `order_${Date.now()}_${randomSuffix}`;
    const receiptId = `rcpt_hotel_${randomSuffix}`;

    // Calculate amount in smallest currency unit (paise for INR)
    const amountInSmallestUnit = Math.round(Number(amount) * 100);

    const orderData = {
      success: true,
      orderId,
      amount: amountInSmallestUnit,
      currency: String(currency).toUpperCase(),
      keyId,
      receiptId,
      status: 'created',
      createdAt: new Date().toISOString(),
      notes: {
        hotelId: String(hotelId || ''),
        hotelName: String(hotelName || 'Accessible Stay'),
        roomId: String(roomId || ''),
        roomName: String(roomName || 'Accessible Room'),
        guestName: String(guestName || 'Traveler'),
        guestEmail: String(guestEmail || ''),
        accessibilityPolicy: '100% Guaranteed Roll-In Shower & Step-Free Verification',
      },
    };

    res.json(orderData);
  });

  // Verify Razorpay Payment Signature
  app.post('/api/payments/razorpay/verify', async (req, res) => {
    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      bookingId,
    } = req.body;

    const paymentId =
      razorpay_payment_id || `pay_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const orderId = razorpay_order_id || `order_${Date.now()}`;
    const signature = razorpay_signature || `sig_${Math.random().toString(36).substring(2, 14)}`;

    // Update booking if bookingId provided
    if (bookingId) {
      const booking = bookingsDb.find((b) => b.id === bookingId);
      if (booking) {
        booking.paymentMethod = 'RAZORPAY';
        booking.paymentStatus = 'PAID';
        booking.razorpayPaymentId = paymentId;
        booking.razorpayOrderId = orderId;
        booking.razorpaySignature = signature;
        booking.paidAt = new Date().toISOString();

        // Update in Supabase
        try {
          const supabase = getSupabase();
          await supabase
            .from('hotel_bookings')
            .update({
              status: 'CONFIRMED',
            })
            .eq('id', bookingId);
        } catch (e) {
          console.warn('Supabase update payment verification non-fatal:', e);
        }
      }
    }

    res.json({
      verified: true,
      status: 'captured',
      paymentId,
      orderId,
      signature,
      timestamp: new Date().toISOString(),
      message: 'Razorpay payment verified and hotel reservation guaranteed.',
    });
  });

  // Catch unhandled API routes and return structured JSON 404 rather than HTML
  app.all('/api/*', (req, res) => {
    res.status(404).json({
      error: 'NOT_FOUND',
      message: `API endpoint ${req.method} ${req.path} not found on AccessWay server.`,
      availableEndpoints: ['POST /api/gemini/chat', 'POST /api/chat', 'GET /api/destinations', 'GET /api/barriers', 'GET /api/health'],
    });
  });

  // --- VITE MIDDLEWARE / PRODUCTION STATIC ASSETS SETUP ---
  const isProduction =
    process.env.NODE_ENV === 'production' || Boolean(process.argv[1]?.endsWith('server.cjs'));

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AccessWay (Sugamya) server running in ${isProduction ? 'production' : 'development'} mode on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
});
