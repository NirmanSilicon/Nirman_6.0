import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Users,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  MapPin,
  Camera,
  Play,
  Check,
  RotateCcw,
  Search,
  Filter,
  Eye,
  ChevronRight,
  TrendingDown,
  Activity,
  Zap,
  ArrowRight,
  AlertOctagon,
  RefreshCw,
  Plus,
  Compass,
  FileText,
  Sliders,
  Send,
} from 'lucide-react';
import EvidencePhotoPicker from './EvidencePhotoPicker';

interface AdminDashboardProps {
  onNavigate: (page: 'LANDING' | 'NAVIGATOR' | 'COMMAND_CENTER' | 'PREDICTIONS' | 'REROUTING' | 'INTERVENTIONS') => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  // Navigation & Tabs
  const [activeTab, setActiveTab] = useState<'QUEUE' | 'STUDIO' | 'USERS' | 'HISTORY' | 'AUDIT'>('QUEUE');

  // Statistics
  const [stats, setStats] = useState({
    users_total: 1284,
    users_active: 846,
    incidents_pending: 2,
    incidents_approved: 42,
    incidents_rejected: 13,
    system_status: 'ONLINE',
    digital_twin_mode: 'HYBRID',
  });

  // Incidents Queue & Selected Review
  const [incidents, setIncidents] = useState<any[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<any | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // AI Recommendation & Studio State
  const [objectiveProfile, setObjectiveProfile] = useState<string>('BALANCED');
  const [approvalResult, setApprovalResult] = useState<any | null>(null);
  const [simulationResult, setSimulationResult] = useState<any | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // Users Roster
  const [users, setUsers] = useState<any[]>([]);
  const [userRoleFilter, setUserRoleFilter] = useState<string>('ALL');

  // Audit Log
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Modals
  const [isInjectModalOpen, setIsInjectModalOpen] = useState<boolean>(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState<boolean>(false);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [viewingEvidenceUrl, setViewingEvidenceUrl] = useState<string | null>(null);

  // Form for Inject Incident
  const [injectForm, setInjectForm] = useState({
    type: 'ROAD_BLOCKAGE',
    title: '',
    location_name: 'Patia Transit Corridor (Edge #8673)',
    location_edge_id: 8673,
    severity: 4,
    duration_minutes: 30,
    description: '',
    evidence_photo: null as string | null,
  });

  // Load Initial Data
  const fetchOverview = async () => {
    try {
      const res = await fetch('/api/v1/admin/overview/');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to fetch overview stats:', err);
    }
  };

  const fetchIncidents = async () => {
    try {
      const res = await fetch('/api/v1/admin/incidents/');
      if (res.ok) {
        const data = await res.json();
        setIncidents(data.incidents || []);
      }
    } catch (err) {
      console.error('Failed to fetch incidents:', err);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/v1/admin/users/');
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const res = await fetch('/api/v1/admin/audit-log/');
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data.audit_logs || []);
      }
    } catch (err) {
      console.error('Failed to fetch audit log:', err);
    }
  };

  useEffect(() => {
    fetchOverview();
    fetchIncidents();
    fetchUsers();
    fetchAuditLogs();

    const interval = setInterval(() => {
      fetchOverview();
      fetchIncidents();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Handle Approve Incident
  const handleApproveIncident = async (incId: string) => {
    setIsProcessing(true);
    setActionSuccessMessage(null);
    try {
      const res = await fetch(`/api/v1/admin/incidents/${incId}/approve/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ objective_profile: objectiveProfile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Approval failed');

      setApprovalResult(data);
      setSelectedIncident(data.incident);
      setActiveTab('STUDIO');
      setActionSuccessMessage(`Incident approved into isolated Sandbox (Scenario ${data.scenario_id}).`);
      fetchIncidents();
      fetchOverview();
      fetchAuditLogs();
    } catch (err: any) {
      alert(`Approval error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Reject Incident
  const handleRejectIncident = async () => {
    if (!selectedIncident) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/v1/admin/incidents/${selectedIncident.id}/reject/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rejection_reason: rejectionReason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Rejection failed');

      setIsRejectModalOpen(false);
      setRejectionReason('');
      setSelectedIncident(null);
      setActionSuccessMessage(`Incident ${data.incident_id} marked as REJECTED.`);
      fetchIncidents();
      fetchOverview();
      fetchAuditLogs();
    } catch (err: any) {
      alert(`Rejection error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Objective Profile Change
  const handleProfileChange = async (newProfile: string) => {
    setObjectiveProfile(newProfile);
    if (!selectedIncident) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/v1/admin/incidents/${selectedIncident.id}/recommend/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: newProfile }),
      });
      const data = await res.json();
      if (res.ok && approvalResult) {
        setApprovalResult({
          ...approvalResult,
          recommendation: data.recommendation,
          all_candidates: data.all_candidates,
          profile_used: newProfile,
        });
      }
    } catch (err) {
      console.error('Failed to change objective profile:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Simulate Response (Sandbox)
  const handleSimulateResponse = async () => {
    if (!selectedIncident) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/v1/admin/incidents/${selectedIncident.id}/simulate/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidate_id: approvalResult?.recommendation?.id || 'rec-disp-02',
          profile: objectiveProfile,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Simulation failed');
      setSimulationResult(data);
      setActionSuccessMessage('Sandbox simulation complete. Review 3-way impact comparison below.');
      fetchAuditLogs();
    } catch (err: any) {
      alert(`Simulation error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Final Human Approval & Application
  const handleApplyIntervention = async () => {
    if (!selectedIncident) return;
    setIsProcessing(true);
    try {
      const candidate = approvalResult?.recommendation || {
        action_type: 'DISPATCH_ADDITIONAL',
        target_vehicle_id: 'SPARE-BUS-01',
        target_route_id: 4,
        title: 'Dispatch Reserve Bus MO-BUS-B17',
      };
      const res = await fetch(`/api/v1/admin/incidents/${selectedIncident.id}/apply/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidate }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Application failed');

      setActionSuccessMessage(`Intervention successfully approved and dispatched to live digital twin!`);
      fetchIncidents();
      fetchOverview();
      fetchAuditLogs();
    } catch (err: any) {
      alert(`Application error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Admin Inject Incident
  const handleInjectSubmit = async () => {
    setIsProcessing(true);
    try {
      const payload = {
        source: 'ADMIN_INJECTION',
        type: injectForm.type,
        incident_type: injectForm.type,
        title: injectForm.title || `${injectForm.type.replace(/_/g, ' ')}`,
        location_name: injectForm.location_name,
        location_edge_id: injectForm.location_edge_id,
        severity: injectForm.severity,
        duration_minutes: injectForm.duration_minutes,
        description: injectForm.description,
        evidence_photo: injectForm.evidence_photo,
        reported_by: 'Admin (Ops Lead)',
      };
      const res = await fetch('/api/v1/admin/incidents/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Creation failed');

      setIsInjectModalOpen(false);
      setInjectForm({
        type: 'ROAD_BLOCKAGE',
        title: '',
        location_name: 'Patia Transit Corridor (Edge #8673)',
        location_edge_id: 8673,
        severity: 4,
        duration_minutes: 30,
        description: '',
        evidence_photo: null,
      });
      setActionSuccessMessage(`Incident ${data.incident.id} logged with status PENDING in approval queue.`);
      fetchIncidents();
      fetchOverview();
      fetchAuditLogs();
    } catch (err: any) {
      alert(`Incident injection failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  // Filtered lists
  const pendingIncidents = incidents.filter((i) => i.status === 'PENDING');
  const filteredIncidents = incidents.filter((i) => {
    if (statusFilter !== 'ALL' && i.status !== statusFilter) return false;
    if (sourceFilter !== 'ALL' && i.source !== sourceFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        i.title?.toLowerCase().includes(q) ||
        i.id?.toLowerCase().includes(q) ||
        i.location_name?.toLowerCase().includes(q) ||
        i.reported_by_name?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredUsers = users.filter((u) => {
    if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) return false;
    return true;
  });

  return (
    <div className="w-screen h-screen flex flex-col font-sans bg-zinc-950 text-zinc-100 overflow-hidden select-none">
      {/* ========================================================================= */}
      {/* 1. TOP HEADER */}
      {/* ========================================================================= */}
      <header className="bg-zinc-950/95 backdrop-blur-xl border-b border-zinc-800 px-6 py-3 flex items-center justify-between z-30 shadow-2xl shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20 border border-amber-400/40">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-black tracking-wide uppercase text-white">TransitTwin Admin Console</h1>
                <span className="text-[10px] font-mono font-bold bg-amber-950/80 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full">
                  GOVERNANCE MODE
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 font-mono">Incident Governance & Network Operations</p>
            </div>
          </div>

          <div className="h-6 w-px bg-zinc-800 mx-2 hidden md:block" />

          <div className="hidden md:flex items-center gap-2 text-xs font-mono">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/70 text-emerald-400 border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Administrator</span>
            </span>
            <span className="text-zinc-500">|</span>
            <span className="text-zinc-400">System: <strong className="text-emerald-400">ONLINE</strong></span>
            <span className="text-zinc-500">|</span>
            <span className="text-zinc-400">Mode: <strong className="text-cyan-400">HYBRID</strong></span>
          </div>
        </div>

        {/* Top Actions & Navigation */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsInjectModalOpen(true)}
            className="flex items-center gap-1.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-lg shadow-amber-600/30 border border-amber-400/40 transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>INJECT INCIDENT</span>
          </button>

          <button
            onClick={() => onNavigate('COMMAND_CENTER')}
            className="flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white px-3 py-2 rounded-xl text-xs font-bold border border-zinc-700 transition-all cursor-pointer shadow-sm"
            title="Open Operator Command Center"
          >
            <span>←</span>
            <span>Command Center</span>
          </button>

          <button
            onClick={() => onNavigate('NAVIGATOR')}
            className="flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-cyan-300 px-3 py-2 rounded-xl text-xs font-bold border border-zinc-700 transition-all cursor-pointer"
          >
            <span>Bus Navigator</span>
          </button>

          <button
            onClick={() => onNavigate('LANDING')}
            className="flex items-center gap-1 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white px-2.5 py-2 rounded-xl text-xs font-bold border border-zinc-700 transition-all cursor-pointer"
            title="Home"
          >
            <span>🏠</span>
          </button>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. COMPACT STATISTICS OVERVIEW BAR */}
      {/* ========================================================================= */}
      <section className="bg-zinc-900/60 border-b border-zinc-800/80 px-6 py-2.5 flex items-center justify-between shrink-0 font-mono text-xs overflow-x-auto">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-zinc-500 uppercase text-[10px] font-bold tracking-wider">USERS</span>
            <span className="text-sm font-black text-white">{stats.users_total.toLocaleString()}</span>
          </div>
          <div className="w-px h-4 bg-zinc-800" />
          <div className="flex items-center gap-2">
            <span className="text-zinc-500 uppercase text-[10px] font-bold tracking-wider">ACTIVE</span>
            <span className="text-sm font-black text-cyan-400">{stats.users_active.toLocaleString()}</span>
          </div>
          <div className="w-px h-4 bg-zinc-800" />
          <div className="flex items-center gap-2">
            <span className="text-zinc-500 uppercase text-[10px] font-bold tracking-wider">PENDING QUEUE</span>
            <span className="text-sm font-black text-rose-400 bg-rose-950/60 border border-rose-500/40 px-2 py-0.5 rounded-full animate-pulse">
              {stats.incidents_pending}
            </span>
          </div>
          <div className="w-px h-4 bg-zinc-800" />
          <div className="flex items-center gap-2">
            <span className="text-zinc-500 uppercase text-[10px] font-bold tracking-wider">APPROVED</span>
            <span className="text-sm font-black text-emerald-400">{stats.incidents_approved}</span>
          </div>
          <div className="w-px h-4 bg-zinc-800" />
          <div className="flex items-center gap-2">
            <span className="text-zinc-500 uppercase text-[10px] font-bold tracking-wider">REJECTED</span>
            <span className="text-sm font-black text-zinc-400">{stats.incidents_rejected}</span>
          </div>
        </div>

        {/* Global Success Notification */}
        {actionSuccessMessage && (
          <div className="flex items-center gap-2 bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 px-3 py-1 rounded-lg text-xs animate-in fade-in">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-sans font-medium">{actionSuccessMessage}</span>
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* 3. WORKSPACE TAB NAVIGATION */}
      {/* ========================================================================= */}
      <nav className="bg-zinc-950 border-b border-zinc-800 px-6 flex items-center gap-4 shrink-0">
        <button
          onClick={() => setActiveTab('QUEUE')}
          className={`py-3 px-3 text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
            activeTab === 'QUEUE'
              ? 'text-rose-400 border-rose-500 bg-rose-500/5'
              : 'text-zinc-400 hover:text-zinc-200 border-transparent'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Incident Approval Queue</span>
          {pendingIncidents.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-950 text-rose-300 border border-rose-500/50 font-mono">
              {pendingIncidents.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('STUDIO')}
          className={`py-3 px-3 text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
            activeTab === 'STUDIO'
              ? 'text-purple-400 border-purple-500 bg-purple-500/5'
              : 'text-zinc-400 hover:text-zinc-200 border-transparent'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>AI Recommendation Studio</span>
        </button>

        <button
          onClick={() => setActiveTab('USERS')}
          className={`py-3 px-3 text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
            activeTab === 'USERS'
              ? 'text-cyan-400 border-cyan-500 bg-cyan-500/5'
              : 'text-zinc-400 hover:text-zinc-200 border-transparent'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Management</span>
        </button>

        <button
          onClick={() => setActiveTab('HISTORY')}
          className={`py-3 px-3 text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
            activeTab === 'HISTORY'
              ? 'text-amber-400 border-amber-500 bg-amber-500/5'
              : 'text-zinc-400 hover:text-zinc-200 border-transparent'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Incident History</span>
        </button>

        <button
          onClick={() => setActiveTab('AUDIT')}
          className={`py-3 px-3 text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
            activeTab === 'AUDIT'
              ? 'text-emerald-400 border-emerald-500 bg-emerald-500/5'
              : 'text-zinc-400 hover:text-zinc-200 border-transparent'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Audit Trail</span>
        </button>
      </nav>

      {/* ========================================================================= */}
      {/* 4. MAIN CONTENT AREA */}
      {/* ========================================================================= */}
      <main className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-zinc-950">
        {/* ===================================================================== */}
        {/* TAB 1: INCIDENT APPROVAL QUEUE */}
        {/* ===================================================================== */}
        {activeTab === 'QUEUE' && (
          <div className="space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black tracking-wide text-white uppercase flex items-center gap-2">
                  <span>🚨</span>
                  <span>Incident Approval Queue</span>
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Review incoming SOS distress calls, passenger reports, and simulated injections before scenario creation.
                </p>
              </div>

              {/* Source Filters */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500 font-mono">Source:</span>
                {['ALL', 'SOS', 'USER_REPORT', 'ADMIN_INJECTION'].map((src) => (
                  <button
                    key={src}
                    onClick={() => setSourceFilter(src)}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                      sourceFilter === src
                        ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    {src}
                  </button>
                ))}
              </div>
            </div>

            {/* Queue Cards Grid */}
            {pendingIncidents.length === 0 ? (
              <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto text-xl">
                  ✓
                </div>
                <h3 className="text-sm font-bold text-zinc-200">No Pending Incidents in Queue</h3>
                <p className="text-xs text-zinc-500 max-w-md mx-auto">
                  All reported disruptions have been governed. Use "Inject Incident" above or test a passenger SOS report.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pendingIncidents
                  .filter((inc) => sourceFilter === 'ALL' || inc.source === sourceFilter)
                  .map((inc) => {
                    const isSOS = inc.source === 'SOS';
                    const isHigh = inc.severity >= 4;

                    return (
                      <div
                        key={inc.id}
                        className={`bg-zinc-900/90 border rounded-2xl p-5 shadow-xl transition-all flex flex-col justify-between group hover:border-zinc-600 ${
                          isSOS
                            ? 'border-rose-500/60 shadow-rose-950/30 ring-1 ring-rose-500/20'
                            : 'border-zinc-800 hover:shadow-2xl'
                        }`}
                      >
                        <div className="space-y-3">
                          {/* Card Header */}
                          <div className="flex items-start justify-between gap-2 border-b border-zinc-800 pb-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black border ${
                                    isSOS
                                      ? 'bg-rose-950 text-rose-300 border-rose-500/60 animate-pulse'
                                      : inc.source === 'ADMIN_INJECTION'
                                      ? 'bg-purple-950 text-purple-300 border-purple-500/60'
                                      : 'bg-amber-950 text-amber-300 border-amber-500/60'
                                  }`}
                                >
                                  {isSOS ? '🚨 USER SOS' : inc.source}
                                </span>
                                <span className="text-[11px] font-mono text-zinc-500">{inc.id}</span>
                              </div>
                              <h3 className="text-sm font-black text-zinc-100 mt-1.5">{inc.title}</h3>
                            </div>

                            {/* Severity Badge */}
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black border ${
                                isHigh
                                  ? 'bg-rose-950/90 text-rose-300 border-rose-500/60'
                                  : 'bg-amber-950/90 text-amber-300 border-amber-500/60'
                              }`}
                            >
                              {inc.severity_level || 'HIGH'}
                            </span>
                          </div>

                          {/* Location & Details */}
                          <div className="space-y-1.5 text-xs text-zinc-300">
                            <div className="flex items-center gap-1.5 text-zinc-400 font-mono text-[11px]">
                              <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              <span className="truncate">{inc.location_name}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-zinc-400 font-mono text-[11px]">
                              <Users className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                              <span>Reported by: <strong className="text-zinc-200">{inc.reported_by_name}</strong></span>
                            </div>
                            {inc.description && (
                              <p className="text-xs text-zinc-400 line-clamp-2 bg-zinc-950 p-2.5 rounded-lg border border-zinc-800/60 font-sans mt-2">
                                "{inc.description}"
                              </p>
                            )}
                          </div>

                          {/* Evidence Photo Thumbnail if attached */}
                          {inc.evidence_photo && (
                            <div className="pt-1">
                              <button
                                onClick={() => setViewingEvidenceUrl(inc.evidence_photo)}
                                className="w-full flex items-center justify-between p-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono text-cyan-300 hover:border-cyan-500/50 transition-all cursor-pointer"
                              >
                                <span className="flex items-center gap-1.5">
                                  <Camera className="w-3.5 h-3.5 text-cyan-400" />
                                  <span>Evidence Attached</span>
                                </span>
                                <span className="text-[10px] bg-cyan-950 border border-cyan-600/40 px-2 py-0.5 rounded font-bold">
                                  VIEW PHOTO
                                </span>
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="pt-4 mt-4 border-t border-zinc-800 flex items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedIncident(inc);
                              setIsRejectModalOpen(true);
                            }}
                            className="flex-1 py-2 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-rose-400 text-xs font-bold transition-all cursor-pointer"
                          >
                            Reject
                          </button>
                          <button
                            onClick={() => {
                              setSelectedIncident(inc);
                              handleApproveIncident(inc.id);
                            }}
                            disabled={isProcessing}
                            className="flex-[2] py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black tracking-wide uppercase shadow-md shadow-emerald-950 transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>APPROVE & AI ANALYZE</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* TAB 2: AI RECOMMENDATION STUDIO & SIMULATION SANDBOX */}
        {/* ===================================================================== */}
        {activeTab === 'STUDIO' && (
          <div className="space-y-6 max-w-6xl mx-auto">
            {/* Header & Objective Profiles */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🤖</span>
                    <h2 className="text-base font-black tracking-wide text-white uppercase">AI Response Recommendation Studio</h2>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">
                    Multi-objective optimization evaluates ranked operational interventions before human approval.
                  </p>
                </div>

                {/* Profile Selector */}
                <div className="flex flex-wrap items-center gap-1.5 bg-zinc-950 p-1.5 rounded-xl border border-zinc-800">
                  {[
                    { key: 'BALANCED', label: 'Balanced' },
                    { key: 'MIN_DELAY', label: 'Min Delay' },
                    { key: 'SAFETY_FIRST', label: 'Safety First' },
                    { key: 'ENERGY_EFFICIENT', label: 'Energy' },
                    { key: 'ACCESSIBILITY_FIRST', label: 'Accessibility' },
                  ].map((p) => (
                    <button
                      key={p.key}
                      onClick={() => handleProfileChange(p.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                        objectiveProfile === p.key
                          ? 'bg-purple-600 text-white shadow-md shadow-purple-900/50'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Incident Context */}
              {selectedIncident ? (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs font-mono bg-zinc-950 p-3.5 rounded-xl border border-zinc-800">
                  <div>
                    <span className="text-zinc-500 block text-[10px]">INCIDENT ID</span>
                    <strong className="text-white">{selectedIncident.id} ({selectedIncident.title})</strong>
                  </div>
                  <div>
                    <span className="text-zinc-500 block text-[10px]">LOCATION</span>
                    <strong className="text-cyan-400 truncate block">{selectedIncident.location_name}</strong>
                  </div>
                  <div>
                    <span className="text-zinc-500 block text-[10px]">SEVERITY / DURATION</span>
                    <strong className="text-rose-400">{selectedIncident.severity_level} ({selectedIncident.duration_minutes}m)</strong>
                  </div>
                  <div>
                    <span className="text-zinc-500 block text-[10px]">SCENARIO ID</span>
                    <strong className="text-purple-400">{selectedIncident.scenario_id || 'SC-8821'}</strong>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-zinc-500 font-mono bg-zinc-950 p-3 rounded-lg border border-zinc-800 text-center">
                  Select an incident from the queue to run isolated scenario AI analysis.
                </div>
              )}
            </div>

            {/* AI Recommendation Output Card */}
            {approvalResult?.recommendation && (
              <div className="bg-zinc-900 border border-purple-500/40 rounded-2xl p-6 shadow-2xl space-y-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-black bg-purple-950 text-purple-300 border border-purple-500/50">
                        ⭐ AI TOP RECOMMENDATION
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-zinc-800 text-zinc-300">
                        Priority: {approvalResult.recommendation.priority || 'HIGH'}
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-white mt-1">
                      {approvalResult.recommendation.title || 'Dispatch Spare Bus to Route 4'}
                    </h3>
                  </div>

                  {/* Score & Heuristic Confidence */}
                  <div className="flex items-center gap-4 bg-zinc-950 px-4 py-2 rounded-xl border border-zinc-800 shrink-0 font-mono">
                    <div>
                      <span className="text-[10px] text-zinc-500 block">MULTI-OBJ SCORE</span>
                      <strong className="text-lg text-emerald-400 font-black">
                        {(approvalResult.recommendation.score || 8.7).toFixed(1)} <span className="text-xs text-zinc-500">/ 10</span>
                      </strong>
                    </div>
                    <div className="w-px h-8 bg-zinc-800" />
                    <div>
                      <span className="text-[10px] text-zinc-500 block">CONFIDENCE</span>
                      <strong className="text-lg text-cyan-400 font-black">
                        84% <span className="text-[10px] text-zinc-500 font-normal">(Heuristic)</span>
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Explanation Box */}
                <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-1">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-purple-400">
                    Why this action?
                  </span>
                  <p className="text-xs text-zinc-300 font-sans leading-relaxed">
                    {approvalResult.recommendation.reason ||
                      'Dispatching a spare bus absorbs immediate platform queue surge while avoiding the blocked corridor, minimizing overall network delay and passenger overcrowding.'}
                  </p>
                </div>

                {/* 3-Way Impact Comparison (Baseline vs Incident vs AI Action) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-mono font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Impact Comparison (Baseline vs Incident vs AI Action)</span>
                    </h4>
                    <span className="text-[11px] font-mono text-zinc-500">Pre-Action Sandbox Data</span>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-zinc-800">
                    <table className="w-full text-left font-mono text-xs">
                      <thead className="bg-zinc-950 text-zinc-400 uppercase text-[10px] border-b border-zinc-800">
                        <tr>
                          <th className="py-2.5 px-4">Metric</th>
                          <th className="py-2.5 px-4 text-zinc-400">Baseline (Live)</th>
                          <th className="py-2.5 px-4 text-rose-400">Incident (No Action)</th>
                          <th className="py-2.5 px-4 text-emerald-400 font-bold bg-purple-950/30">AI Action (Simulated)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/60 bg-zinc-950/60">
                        <tr>
                          <td className="py-2.5 px-4 font-bold text-zinc-300">Passenger Delay</td>
                          <td className="py-2.5 px-4 text-zinc-400">4.0 min</td>
                          <td className="py-2.5 px-4 text-rose-400 font-bold">18.5 min (+362%)</td>
                          <td className="py-2.5 px-4 text-emerald-400 font-bold bg-purple-950/20">6.2 min (-66%)</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-bold text-zinc-300">Predicted Crowding</td>
                          <td className="py-2.5 px-4 text-zinc-400">78%</td>
                          <td className="py-2.5 px-4 text-rose-400 font-bold">108% (Overcrowded)</td>
                          <td className="py-2.5 px-4 text-emerald-400 font-bold bg-purple-950/20">82% (Normal)</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-bold text-zinc-300">Affected Passengers</td>
                          <td className="py-2.5 px-4 text-zinc-400">0</td>
                          <td className="py-2.5 px-4 text-rose-400">1,696</td>
                          <td className="py-2.5 px-4 text-emerald-400 bg-purple-950/20">340</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-bold text-zinc-300">Safety Risk Index</td>
                          <td className="py-2.5 px-4 text-zinc-400">2.4 / 10</td>
                          <td className="py-2.5 px-4 text-rose-400">7.1 / 10</td>
                          <td className="py-2.5 px-4 text-emerald-400 bg-purple-950/20">2.8 / 10</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-bold text-zinc-300">Energy Impact</td>
                          <td className="py-2.5 px-4 text-zinc-400">+0 kWh</td>
                          <td className="py-2.5 px-4 text-zinc-400">+0 kWh</td>
                          <td className="py-2.5 px-4 text-amber-400 bg-purple-950/20">+4.2 kWh</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-bold text-zinc-300">Accessibility Compliance</td>
                          <td className="py-2.5 px-4 text-emerald-400">100%</td>
                          <td className="py-2.5 px-4 text-amber-400">Impacted</td>
                          <td className="py-2.5 px-4 text-emerald-400 font-bold bg-purple-950/20">Fully Compliant</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Candidate Alternatives Carousel / List */}
                {approvalResult.all_candidates && approvalResult.all_candidates.length > 1 && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono font-bold uppercase text-zinc-400">
                      Evaluated Candidate Interventions (Ranked by Multi-Objective Profile):
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {approvalResult.all_candidates.map((cand: any, idx: number) => (
                        <div
                          key={cand.id || idx}
                          className={`p-3 rounded-xl border text-xs font-mono transition-all ${
                            idx === 0
                              ? 'bg-purple-950/40 border-purple-500/60 text-purple-200'
                              : 'bg-zinc-950/60 border-zinc-800 text-zinc-400'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold">#{idx + 1} {cand.action_type || 'Action'}</span>
                            <span className="text-[10px] text-emerald-400 font-bold">{(cand.score || 7.5).toFixed(1)}</span>
                          </div>
                          <p className="text-[11px] font-sans text-zinc-400 mt-1 line-clamp-2">{cand.title}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Simulation & Final Decision Controls */}
                <div className="pt-4 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <button
                    onClick={handleSimulateResponse}
                    disabled={isProcessing}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono font-bold border border-zinc-600 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5 text-cyan-400" />
                    <span>SIMULATE IN PRE-ACTION SANDBOX</span>
                  </button>

                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <button
                      onClick={() => handleProfileChange('MIN_DELAY')}
                      className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-bold transition-all cursor-pointer"
                    >
                      Try Another Option
                    </button>
                    <button
                      onClick={handleApplyIntervention}
                      disabled={isProcessing}
                      className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black tracking-wider uppercase shadow-lg shadow-emerald-950 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                      <span>APPROVE & APPLY TO LIVE TWIN</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* TAB 3: USER MANAGEMENT */}
        {/* ===================================================================== */}
        {activeTab === 'USERS' && (
          <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black tracking-wide text-white uppercase flex items-center gap-2">
                  <Users className="w-5 h-5 text-cyan-400" />
                  <span>User Management & Presence</span>
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  View registered passengers, drivers, and operators participating in the transit digital twin.
                </p>
              </div>

              {/* Role Filter */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500 font-mono">Role:</span>
                {['ALL', 'PASSENGER', 'DRIVER', 'OPERATOR', 'ADMIN'].map((role) => (
                  <button
                    key={role}
                    onClick={() => setUserRoleFilter(role)}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                      userRoleFilter === role
                        ? 'bg-cyan-500 text-zinc-950 border-cyan-400'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            {/* Users Roster Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left font-sans text-xs">
                <thead className="bg-zinc-950 text-zinc-400 font-mono uppercase text-[10px] border-b border-zinc-800">
                  <tr>
                    <th className="py-3.5 px-4">User</th>
                    <th className="py-3.5 px-4">Role</th>
                    <th className="py-3.5 px-4">Joined</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Incidents Reported</th>
                    <th className="py-3.5 px-4">Last Active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 font-mono text-zinc-300">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-zinc-800/40 transition-colors">
                      <td className="py-3 px-4 font-sans flex items-center gap-3">
                        <img
                          src={u.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${u.name}`}
                          alt={u.name}
                          className="w-8 h-8 rounded-full border border-zinc-700 bg-zinc-950"
                        />
                        <div>
                          <strong className="text-white block font-bold">{u.name}</strong>
                          <span className="text-[11px] text-zinc-500 font-mono">{u.email}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            u.role === 'ADMIN'
                              ? 'bg-purple-950 text-purple-300 border-purple-500/50'
                              : u.role === 'DRIVER'
                              ? 'bg-amber-950 text-amber-300 border-amber-500/50'
                              : u.role === 'OPERATOR'
                              ? 'bg-blue-950 text-blue-300 border-blue-500/50'
                              : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-zinc-400">{u.joined}</td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              u.status === 'ONLINE' ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'
                            }`}
                          />
                          <span className={u.status === 'ONLINE' ? 'text-emerald-400' : 'text-zinc-500'}>
                            {u.status}
                          </span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-zinc-200">
                        {u.incidents_reported || 0}
                      </td>
                      <td className="py-3 px-4 text-zinc-400">{u.last_active}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* TAB 4: INCIDENT HISTORY */}
        {/* ===================================================================== */}
        {activeTab === 'HISTORY' && (
          <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black tracking-wide text-white uppercase flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-400" />
                  <span>Incident Governance History</span>
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Complete historical record of all passenger SOS calls, user reports, and administrative injections.
                </p>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500 font-mono">Status:</span>
                {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'APPLIED'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                      statusFilter === st
                        ? 'bg-amber-500 text-zinc-950 border-amber-400'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* History Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left font-sans text-xs">
                <thead className="bg-zinc-950 text-zinc-400 font-mono uppercase text-[10px] border-b border-zinc-800">
                  <tr>
                    <th className="py-3.5 px-4">Incident ID</th>
                    <th className="py-3.5 px-4">Source</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-4">Reporter</th>
                    <th className="py-3.5 px-4">Severity</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Admin Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 font-mono text-zinc-300">
                  {filteredIncidents.map((inc) => (
                    <tr key={inc.id} className="hover:bg-zinc-800/40 transition-colors">
                      <td className="py-3 px-4 font-bold text-white">{inc.id}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            inc.source === 'SOS'
                              ? 'bg-rose-950 text-rose-300 border-rose-500/60'
                              : inc.source === 'ADMIN_INJECTION'
                              ? 'bg-purple-950 text-purple-300 border-purple-500/60'
                              : 'bg-amber-950 text-amber-300 border-amber-500/60'
                          }`}
                        >
                          {inc.source}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-sans text-zinc-200">{inc.title || inc.incident_type}</td>
                      <td className="py-3 px-4 text-zinc-400">{inc.reported_by_name}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            inc.severity >= 4 ? 'text-rose-400' : 'text-amber-400'
                          }`}
                        >
                          {inc.severity_level || 'HIGH'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            inc.status === 'APPROVED' || inc.status === 'APPLIED'
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-500/60'
                              : inc.status === 'REJECTED'
                              ? 'bg-zinc-800 text-zinc-400 border-zinc-700'
                              : 'bg-rose-950 text-rose-300 border-rose-500/60 animate-pulse'
                          }`}
                        >
                          {inc.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-zinc-400 text-[11px]">
                        {inc.applied_at
                          ? `Applied by ${inc.approved_by || 'Admin'}`
                          : inc.approved_at
                          ? `Approved by ${inc.approved_by || 'Admin'}`
                          : inc.rejected_at
                          ? `Rejected: ${inc.rejection_reason || 'N/A'}`
                          : 'Pending Review'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* TAB 5: AUDIT TRAIL */}
        {/* ===================================================================== */}
        {activeTab === 'AUDIT' && (
          <div className="space-y-6 max-w-5xl mx-auto">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black tracking-wide text-white uppercase flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-400" />
                  <span>Administrative Audit Trail</span>
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Immutable chronological ledger of all operator reviews, scenario creations, and applied interventions.
                </p>
              </div>
              <button
                onClick={fetchAuditLogs}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Logs</span>
              </button>
            </div>

            {/* Audit Log Timeline */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl space-y-4">
              {auditLogs.length === 0 ? (
                <div className="text-xs font-mono text-zinc-500 text-center py-8">
                  No administrative actions recorded in the current session.
                </div>
              ) : (
                <div className="space-y-3 font-mono text-xs">
                  {auditLogs.map((log, idx) => (
                    <div
                      key={log.id || idx}
                      className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/80 flex items-start gap-4 hover:border-zinc-700 transition-colors"
                    >
                      <span className="text-zinc-500 text-[11px] whitespace-nowrap pt-0.5">{log.timestamp}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <strong className="text-cyan-400">{log.operator || 'System'}</strong>
                          <span className="text-zinc-600">•</span>
                          <span className="text-zinc-200">{log.action}</span>
                        </div>
                        {log.scenario_id && (
                          <span className="text-[10px] text-purple-400 mt-1 block">Scenario: {log.scenario_id}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ========================================================================= */}
      {/* 5. INJECT INCIDENT MODAL (Admin-Created Incident) */}
      {/* ========================================================================= */}
      {isInjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-zinc-900 border border-amber-500/50 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">⚡</span>
                <h3 className="text-sm font-black text-white uppercase tracking-wide">Inject Disruption Incident</h3>
              </div>
              <button
                onClick={() => setIsInjectModalOpen(false)}
                className="text-zinc-400 hover:text-white text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs font-sans">
              <div>
                <label className="text-zinc-400 font-mono text-[11px] block mb-1 uppercase font-bold">
                  Incident Type
                </label>
                <select
                  value={injectForm.type}
                  onChange={(e) => setInjectForm({ ...injectForm, type: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-white font-mono focus:border-amber-500 outline-none"
                >
                  <option value="ROAD_BLOCKAGE">Road Blockage / Closure</option>
                  <option value="ROAD_ACCIDENT">Road Accident</option>
                  <option value="BUS_BREAKDOWN">Bus Engine Breakdown</option>
                  <option value="TRAFFIC_CONGESTION">Severe Traffic Congestion</option>
                  <option value="PASSENGER_SURGE">Passenger Demand Surge</option>
                  <option value="LARGE_EVENT">Large Event / Concert</option>
                  <option value="WEATHER_DISRUPTION">Waterlogging / Weather Hazard</option>
                </select>
              </div>

              <div>
                <label className="text-zinc-400 font-mono text-[11px] block mb-1 uppercase font-bold">
                  Location Name / Corridor
                </label>
                <input
                  type="text"
                  value={injectForm.location_name}
                  onChange={(e) => setInjectForm({ ...injectForm, location_name: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-white font-mono focus:border-amber-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 font-mono text-[11px] block mb-1 uppercase font-bold">Severity</label>
                  <select
                    value={injectForm.severity}
                    onChange={(e) => setInjectForm({ ...injectForm, severity: parseInt(e.target.value) })}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-white font-mono focus:border-amber-500 outline-none"
                  >
                    <option value="5">Critical (5/5)</option>
                    <option value="4">High (4/5)</option>
                    <option value="3">Moderate (3/5)</option>
                    <option value="2">Medium (2/5)</option>
                    <option value="1">Low (1/5)</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400 font-mono text-[11px] block mb-1 uppercase font-bold">
                    Duration (mins)
                  </label>
                  <input
                    type="number"
                    value={injectForm.duration_minutes}
                    onChange={(e) => setInjectForm({ ...injectForm, duration_minutes: parseInt(e.target.value) || 30 })}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-white font-mono focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-400 font-mono text-[11px] block mb-1 uppercase font-bold">
                  Description / Operational Notes
                </label>
                <textarea
                  value={injectForm.description}
                  onChange={(e) => setInjectForm({ ...injectForm, description: e.target.value })}
                  placeholder="Details regarding lane obstruction, expected bus delays..."
                  rows={2}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-white font-sans focus:border-amber-500 outline-none resize-none"
                />
              </div>

              {/* Photo Evidence Picker */}
              <EvidencePhotoPicker
                value={injectForm.evidence_photo}
                onChange={(photo) => setInjectForm({ ...injectForm, evidence_photo: photo })}
              />
            </div>

            <div className="pt-3 border-t border-zinc-800 flex gap-3">
              <button
                onClick={() => setIsInjectModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleInjectSubmit}
                disabled={isProcessing}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-xs uppercase shadow-md shadow-amber-950 cursor-pointer disabled:opacity-50"
              >
                SUBMIT TO QUEUE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. REJECTION REASON MODAL */}
      {/* ========================================================================= */}
      {isRejectModalOpen && selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-zinc-900 border border-rose-500/50 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
              <XCircle className="w-5 h-5 text-rose-400" />
              <h3 className="text-sm font-black text-white uppercase">Reject Incident {selectedIncident.id}</h3>
            </div>

            <p className="text-xs text-zinc-400">
              Please enter an optional rejection reason. No scenario or AI action will be generated.
            </p>

            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Normal traffic cycle, duplicate report, minor delay not requiring operational changes..."
              rows={3}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-white text-xs font-sans focus:border-rose-500 outline-none resize-none"
            />

            <div className="pt-2 flex gap-3">
              <button
                onClick={() => setIsRejectModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectIncident}
                disabled={isProcessing}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase shadow-md cursor-pointer disabled:opacity-50"
              >
                CONFIRM REJECTION
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. EVIDENCE PHOTO VIEWER MODAL */}
      {/* ========================================================================= */}
      {viewingEvidenceUrl && (
        <div
          onClick={() => setViewingEvidenceUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-6 cursor-pointer"
        >
          <div className="relative max-w-2xl w-full bg-zinc-900 border border-zinc-700 rounded-2xl overflow-hidden p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <span className="text-xs font-mono font-bold text-cyan-400 flex items-center gap-1.5">
                <Camera className="w-4 h-4" />
                <span>Uploaded Incident Photo Evidence</span>
              </span>
              <button onClick={() => setViewingEvidenceUrl(null)} className="text-zinc-400 hover:text-white text-sm cursor-pointer">
                ✕
              </button>
            </div>
            <img src={viewingEvidenceUrl} alt="Evidence" className="w-full max-h-[70vh] object-contain rounded-xl border border-zinc-800" />
            <p className="text-[11px] text-zinc-500 font-mono text-center">
              Evidence provides context to administrator for review and approval.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
