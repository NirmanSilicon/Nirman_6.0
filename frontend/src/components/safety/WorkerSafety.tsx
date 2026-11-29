import React, { useState } from 'react';
import { useMechGuardStore } from '../../store/useMechGuardStore';
import { WorkerFigure } from './WorkerFigure';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Camera, 
  HardHat, 
  Users, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Sparkles,
  UserCheck,
  UserX,
  Flame,
  Radio,
  Activity,
  HeartCrack
} from 'lucide-react';

interface ScenarioDef {
  id: string;
  name: string;
  badge: string;
  badgeColor: string;
  desc: string;
  persons: number;
  missing_helmet: boolean;
  missing_vest: boolean;
  zone_violation: boolean;
  fallen?: boolean;
}

const SAFETY_SCENARIOS: ScenarioDef[] = [
  {
    id: "compliant",
    name: "1. Fully Compliant",
    badge: "100% SAFE",
    badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
    desc: "1 worker with hard hat & high-vis vest operating safely outside danger perimeter.",
    persons: 1,
    missing_helmet: false,
    missing_vest: false,
    zone_violation: false,
    fallen: false
  },
  {
    id: "missing_helmet",
    name: "2. Missing Hard Hat",
    badge: "PPE NON-COMPLIANCE",
    badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/40",
    desc: "Worker in factory walkway with no safety helmet. Head injury risk.",
    persons: 1,
    missing_helmet: true,
    missing_vest: false,
    zone_violation: false,
    fallen: false
  },
  {
    id: "missing_vest",
    name: "3. Missing High-Vis Vest",
    badge: "VISIBILITY RISK",
    badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/40",
    desc: "Worker wearing hard hat but missing fluorescent safety vest near forklift aisle.",
    persons: 1,
    missing_helmet: false,
    missing_vest: true,
    zone_violation: false,
    fallen: false
  },
  {
    id: "no_ppe",
    name: "4. No PPE At All",
    badge: "CRITICAL PPE VIOLATION",
    badgeColor: "bg-rose-500/20 text-rose-300 border-rose-500/40",
    desc: "Complete non-compliance: worker without helmet and without vest near active drive.",
    persons: 1,
    missing_helmet: true,
    missing_vest: true,
    zone_violation: false,
    fallen: false
  },
  {
    id: "zone_breach",
    name: "5. Hazard Zone Breach",
    badge: "PERIMETER INTRUSION",
    badgeColor: "bg-rose-500/20 text-rose-300 border-rose-500/40",
    desc: "Worker with full PPE crosses yellow boundary directly next to revolving conveyor.",
    persons: 1,
    missing_helmet: false,
    missing_vest: false,
    zone_violation: true,
    fallen: false
  },
  {
    id: "dual_critical",
    name: "6. Dual Hazard (Rule R1)",
    badge: "MAX RISK ESCALATION",
    badgeColor: "bg-red-600/30 text-red-200 border-red-500 shadow-glow",
    desc: "Worker inside danger perimeter WITHOUT helmet near vibrating motor. Triggers Rule R1.",
    persons: 1,
    missing_helmet: true,
    missing_vest: false,
    zone_violation: true,
    fallen: false
  },
  {
    id: "multi_worker",
    name: "7. Multi-Worker Crowding",
    badge: "2 WORKERS DETECTED",
    badgeColor: "bg-purple-500/20 text-purple-300 border-purple-500/40",
    desc: "Two workers: Worker #01 inside danger perimeter, Worker #02 assisting without helmet.",
    persons: 2,
    missing_helmet: true,
    missing_vest: false,
    zone_violation: true,
    fallen: false
  },
  {
    id: "worker_fallen",
    name: "8. Man Down / Worker Fall",
    badge: "EMERGENCY FALL DETECTED",
    badgeColor: "bg-red-700/40 text-red-100 border-red-600 animate-pulse",
    desc: "Slip & fall detected! Worker collapsed horizontally inside the moving machinery zone.",
    persons: 1,
    missing_helmet: true,
    missing_vest: false,
    zone_violation: true,
    fallen: true
  }
];

export const WorkerSafety: React.FC = () => {
  const { state } = useMechGuardStore();
  const [activeScenarioId, setActiveScenarioId] = useState<string>("dual_critical");
  const [selectedCamera, setSelectedCamera] = useState("CAM-01 (Conveyor Drive Area)");

  const applyScenario = async (sc: ScenarioDef) => {
    setActiveScenarioId(sc.id);
    const params = new URLSearchParams({
      persons: sc.persons.toString(),
      missing_helmet: sc.missing_helmet.toString(),
      missing_vest: sc.missing_vest.toString(),
      zone_violation: sc.zone_violation.toString(),
      unsafe_proximity: sc.zone_violation.toString(),
      scenario: sc.fallen ? "WORKER_FALLEN" : sc.id
    });

    try {
      await fetch(`http://localhost:8000/api/v1/safety/update?${params.toString()}`, {
        method: "POST"
      });
    } catch (e) {
      console.warn("Backend update failed, updating state locally", e);
    }
  };

  const isFallen = activeScenarioId === "worker_fallen";
  const isMultiWorker = activeScenarioId === "multi_worker" || state.safety.persons_detected > 1;

  const ppeItems = [
    { name: "Safety Helmet (Hard Hat)", required: true, status: !state.safety.missing_ppe.includes("helmet") },
    { name: "High-Visibility Vest", required: true, status: !state.safety.missing_ppe.includes("vest") },
    { name: "Industrial Steel-Toe Boots", required: true, status: true },
    { name: "Cut-Resistant Safety Gloves", required: false, status: !isFallen },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="glass-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#38D6E8]/10 border border-[#38D6E8]/30">
            <ShieldCheck className="w-6 h-6 text-[#38D6E8]" />
          </div>
          <div>
            <h2 className="text-xl font-heading font-bold text-slate-100">
              Worker Safety Copilot & Scenario Simulator
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live YOLO PPE classification, polygon danger zone breach tracking, and worker incident scenarios
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select 
            value={selectedCamera}
            onChange={(e) => setSelectedCamera(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#080F1B] border border-slate-700 text-xs font-mono text-slate-200"
          >
            <option>CAM-01 (Conveyor Drive Area)</option>
            <option>CAM-02 (Assembly Workstation)</option>
            <option>CAM-03 (Loading Bay)</option>
          </select>
        </div>
      </div>

      {/* Interactive 8-Scenario Quick Switcher */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#38D6E8]" />
            <h3 className="font-heading font-semibold text-sm text-slate-100">
              Test & Demonstrate Safety Scenarios (1-Click Switcher)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Click any scenario to see real-time AI reaction
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-2.5">
          {SAFETY_SCENARIOS.map((sc) => {
            const isSelected = activeScenarioId === sc.id;
            return (
              <button
                key={sc.id}
                onClick={() => applyScenario(sc)}
                className={`p-3 rounded-xl text-left border transition-all ${
                  isSelected
                    ? "bg-[#38D6E8]/15 border-[#38D6E8] shadow-[0_0_15px_rgba(56,214,232,0.25)]"
                    : "bg-[#080F1B] border-slate-800 hover:border-slate-700 text-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-100">{sc.name}</span>
                </div>
                <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border block truncate ${sc.badgeColor}`}>
                  {sc.badge}
                </span>
                <p className="text-[10px] text-slate-400 mt-1 line-clamp-2">
                  {sc.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main CCTV Feed + Real-time PPE Inspection */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CCTV Camera Stream Canvas (Spans 2 cols) */}
        <div className="lg:col-span-2 glass-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#38D6E8]" />
              <span className="font-heading font-semibold text-sm text-slate-200">
                {selectedCamera} — RTSP LIVE INFERENCE
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                14.8 FPS
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40">
                YOLOv8n-PPE
              </span>
            </div>
          </div>

          {/* High Resolution Stream Box */}
          <div className="relative h-88 min-h-[350px] rounded-xl bg-[#080F1B] border border-slate-800 overflow-hidden flex items-center justify-center">
            {/* Grid Backdrop */}
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#38D6E8_1px,transparent_1px)] [background-size:20px_20px]" />

            {/* Configured Hazardous Danger Polygon */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              <polygon
                points="40,45 85,45 95,95 35,95"
                fill={state.safety.zone_violation ? "rgba(251, 122, 130, 0.28)" : "rgba(245, 185, 94, 0.16)"}
                stroke={state.safety.zone_violation ? "#FB7A82" : "#F5B95E"}
                strokeWidth="2"
                strokeDasharray={state.safety.zone_violation ? "none" : "3 2"}
              />
              <text x="45" y="52" fill="#F5B95E" fontSize="3.5" fontFamily="monospace" fontWeight="bold">
                PROXIMITY DANGER ZONE
              </text>
            </svg>

            {/* WORKER #01 Bounding Box & Figure */}
            {state.safety.persons_detected > 0 ? (
              <div 
                className={`absolute transition-all duration-700 rounded-lg p-1.5 border-2 flex flex-col justify-between overflow-hidden ${
                  state.safety.zone_violation || state.safety.missing_ppe.length > 0 || isFallen
                    ? "border-[#FB7A82] bg-[#FB7A82]/20 shadow-criticalGlow"
                    : "border-[#61E7AD] bg-[#61E7AD]/15"
                }`}
                style={{
                  top: state.safety.zone_violation ? (isFallen ? "55%" : "42%") : "26%",
                  left: state.safety.zone_violation ? (isFallen ? "45%" : "54%") : "15%",
                  width: isFallen ? "160px" : "125px",
                  height: isFallen ? "110px" : "190px"
                }}
              >
                {/* Floating Detection Status Tags */}
                <div className="text-[10px] font-mono font-bold space-y-0.5 z-10">
                  <div className={`px-1.5 py-0.5 rounded text-black font-extrabold flex items-center justify-between ${
                    state.safety.zone_violation || isFallen ? "bg-[#FB7A82]" : "bg-[#61E7AD]"
                  }`}>
                    <span>WORKER #01</span>
                    <span className="text-[8px]">0.94</span>
                  </div>

                  {isFallen && (
                    <div className="bg-red-700 text-white px-1.5 py-0.5 rounded text-[8px] font-extrabold animate-pulse border border-red-300">
                      🚨 FALLEN DETECTED (MAN DOWN)
                    </div>
                  )}

                  {state.safety.missing_ppe.includes("helmet") ? (
                    <div className="bg-rose-600/90 text-white px-1 rounded text-[8px] font-semibold border border-rose-400">
                      ⚠️ MISSING HELMET
                    </div>
                  ) : (
                    <div className="bg-emerald-600/90 text-white px-1 rounded text-[8px] border border-emerald-400">
                      ✓ HELMET OK
                    </div>
                  )}

                  {state.safety.missing_ppe.includes("vest") ? (
                    <div className="bg-rose-600/90 text-white px-1 rounded text-[8px] font-semibold border border-rose-400">
                      ⚠️ MISSING VEST
                    </div>
                  ) : (
                    <div className="bg-emerald-600/90 text-white px-1 rounded text-[8px] border border-emerald-400">
                      ✓ VEST OK
                    </div>
                  )}

                  {state.safety.zone_violation && (
                    <div className="bg-rose-600 text-white px-1 rounded text-[8px] font-extrabold animate-pulse border border-rose-300">
                      ⛔ ZONE INTRUSION
                    </div>
                  )}
                </div>

                {/* Worker Body Silhouette & PPE Illustration */}
                <div className="flex-1 w-full flex items-end justify-center pt-1">
                  <WorkerFigure 
                    hasHelmet={!state.safety.missing_ppe.includes("helmet")}
                    hasVest={!state.safety.missing_ppe.includes("vest")}
                    inZone={state.safety.zone_violation}
                    posture={isFallen ? "fallen" : "standing"}
                  />
                </div>
              </div>
            ) : (
              <span className="text-slate-500 font-mono text-sm">No personnel detected in camera frame</span>
            )}

            {/* WORKER #02 Bounding Box (Shown in Multi-Worker Scenario) */}
            {isMultiWorker && (
              <div 
                className="absolute transition-all duration-700 rounded-lg p-1.5 border-2 border-[#F5B95E] bg-[#F5B95E]/15 flex flex-col justify-between overflow-hidden"
                style={{
                  top: "28%",
                  left: "14%",
                  width: "120px",
                  height: "185px"
                }}
              >
                <div className="text-[10px] font-mono font-bold space-y-0.5 z-10">
                  <div className="px-1.5 py-0.5 rounded text-black font-extrabold bg-[#F5B95E] flex items-center justify-between">
                    <span>WORKER #02</span>
                    <span className="text-[8px]">0.91</span>
                  </div>
                  <div className="bg-rose-600/90 text-white px-1 rounded text-[8px] font-semibold border border-rose-400">
                    ⚠️ MISSING HELMET
                  </div>
                  <div className="bg-emerald-600/90 text-white px-1 rounded text-[8px] border border-emerald-400">
                    ✓ VEST OK
                  </div>
                  <div className="bg-slate-700 text-slate-300 px-1 rounded text-[8px]">
                    SAFE PERIMETER (1.8m)
                  </div>
                </div>

                <div className="flex-1 w-full flex items-end justify-center pt-1">
                  <WorkerFigure 
                    hasHelmet={false}
                    hasVest={true}
                    inZone={false}
                    posture="standing"
                  />
                </div>
              </div>
            )}

            {/* Video Canvas HUD */}
            <div className="absolute top-3 left-3 bg-black/70 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-700 text-[11px] font-mono text-slate-300">
              ● REC 1080p | CCTV CAM-01 | LATENCY: 34ms
            </div>

            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-mono text-slate-300 bg-black/70 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-700">
              <span>PERSONNEL COUNT: {isMultiWorker ? 2 : 1}</span>
              <span>
                INTRUSION STATUS: {state.safety.zone_violation ? "VIOLATION DETECTED" : "CLEAR ZONE"}
              </span>
            </div>
          </div>
        </div>

        {/* Real-time PPE Compliance Checklist */}
        <div className="glass-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <HardHat className="w-5 h-5 text-[#38D6E8]" />
              <h3 className="font-heading font-semibold text-sm text-slate-100">
                Site PPE Compliance Verification
              </h3>
            </div>

            <div className="space-y-3">
              {ppeItems.map((item, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-[#080F1B] border border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-medium text-slate-200 block">{item.name}</span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {item.required ? "Mandatory OSHA standard" : "Recommended"}
                    </span>
                  </div>
                  {item.status ? (
                    <span className="flex items-center gap-1 text-[#61E7AD] font-mono text-xs font-semibold">
                      <CheckCircle2 className="w-4 h-4" /> Detected
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[#FB7A82] font-mono text-xs font-semibold">
                      <XCircle className="w-4 h-4" /> Missing
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#13283D] border border-slate-700/60 mt-4 text-xs font-mono">
            <span className="text-slate-400 block text-[11px]">Safety Score Status</span>
            <span className={`text-lg font-bold ${
              state.safety.missing_ppe.length === 0 && !state.safety.zone_violation && !isFallen
                ? "text-[#61E7AD]" 
                : "text-[#FB7A82]"
            }`}>
              {state.safety.missing_ppe.length === 0 && !state.safety.zone_violation && !isFallen
                ? "100% Compliant (All Clear)" 
                : isFallen 
                ? "EMERGENCY: Worker Down" 
                : "Active Hazard Alert Triggered"}
            </span>
          </div>
        </div>
      </div>

      {/* Tracked Personnel Table */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#38D6E8]" />
            <h3 className="font-heading font-semibold text-sm text-slate-100">
              Active Detected Personnel Directory
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Detected: {isMultiWorker ? 2 : 1} Personnel on Floor
          </span>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-[#080F1B] text-slate-400 font-mono border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-4">PERSON ID</th>
              <th className="py-2.5 px-4">HELMET</th>
              <th className="py-2.5 px-4">HIGH-VIS VEST</th>
              <th className="py-2.5 px-4">ZONE STATUS</th>
              <th className="py-2.5 px-4">PROXIMITY TO CONVEYOR</th>
              <th className="py-2.5 px-4">STATUS / POSTURE</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono">
            <tr className="hover:bg-[#13283D]/30 transition">
              <td className="py-3 px-4 font-semibold text-[#38D6E8]">#W-01 (Operator)</td>
              <td className="py-3 px-4">
                {state.safety.missing_ppe.includes("helmet") ? (
                  <span className="text-[#FB7A82] font-semibold">MISSING</span>
                ) : (
                  <span className="text-[#61E7AD] font-semibold">VERIFIED</span>
                )}
              </td>
              <td className="py-3 px-4">
                {state.safety.missing_ppe.includes("vest") ? (
                  <span className="text-[#FB7A82] font-semibold">MISSING</span>
                ) : (
                  <span className="text-[#61E7AD] font-semibold">VERIFIED</span>
                )}
              </td>
              <td className="py-3 px-4">
                {state.safety.zone_violation ? (
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    IN DANGER ZONE
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                    SAFE ZONE
                  </span>
                )}
              </td>
              <td className="py-3 px-4 text-slate-300">
                {state.safety.zone_violation ? "< 0.4 meters" : "2.6 meters"}
              </td>
              <td className="py-3 px-4 font-bold">
                {isFallen ? (
                  <span className="text-red-400 animate-pulse">FALLEN (EMERGENCY)</span>
                ) : state.safety.zone_violation ? (
                  <span className="text-[#FB7A82]">HAZARD BREACH</span>
                ) : (
                  <span className="text-[#61E7AD]">NORMAL</span>
                )}
              </td>
            </tr>

            {isMultiWorker && (
              <tr className="hover:bg-[#13283D]/30 transition">
                <td className="py-3 px-4 font-semibold text-[#8B5CF6]">#W-02 (Assistant)</td>
                <td className="py-3 px-4 text-[#FB7A82] font-semibold">MISSING</td>
                <td className="py-3 px-4 text-[#61E7AD] font-semibold">VERIFIED</td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                    SAFE WALKWAY
                  </span>
                </td>
                <td className="py-3 px-4 text-slate-300">1.8 meters</td>
                <td className="py-3 px-4 text-amber-400 font-bold">PPE WARNING</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
