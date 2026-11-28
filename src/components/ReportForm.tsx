import React, { useEffect, useState } from 'react';
import { CheckCircle2, LocateFixed, Mic, MicOff, Save } from 'lucide-react';
import { localDb } from '../db/localDb';
import { OFFLINE_MAP_PACKAGE } from '../data/regionBhubaneswar';
import {
  INCIDENT_CATEGORY_META,
  RESOURCE_META,
  type AvailabilityStatus,
  type Facility,
  type IncidentCategory,
  type ResqReport,
  type ResourceType,
  type SeverityLevel,
  type UserSession,
} from '../types/resqnet';
import { generateReportId, validateReportInput } from '../utils/reportLogic';
import { OfflineMap } from './OfflineMap';

interface ReportFormProps {
  session: UserSession;
  facilities: Facility[];
  reports: ResqReport[];
  isOffline: boolean;
  isDark?: boolean;
  preselectedFacility?: Facility | null;
  onClearPreselectedFacility?: () => void;
  onReportSaved: (report: ResqReport, triggerSync: boolean) => void;
}

export const ReportForm: React.FC<ReportFormProps> = ({
  session,
  facilities,
  reports,
  isOffline,
  isDark = false,
  preselectedFacility,
  onClearPreselectedFacility,
  onReportSaved,
}) => {
  const [category, setCategory] = useState<IncidentCategory>('ROAD_BLOCKED');
  const [severity, setSeverity] = useState<SeverityLevel>('CRITICAL');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [facilityId, setFacilityId] = useState('');
  const [locationLabel, setLocationLabel] = useState('Jayadev Vihar · Sector 4');
  const [latitude, setLatitude] = useState(OFFLINE_MAP_PACKAGE.center.lat);
  const [longitude, setLongitude] = useState(OFFLINE_MAP_PACKAGE.center.lng);
  const [showMapPicker, setShowMapPicker] = useState(false);

  // Resource / facility status fields
  const [resourceType, setResourceType] = useState<ResourceType>('FOOD_PACKETS');
  const [availableQty, setAvailableQty] = useState<string>('0');
  const [requiredQty, setRequiredQty] = useState<string>('500');
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>('EXHAUSTED');

  // Voice draft helper (optional browser speech-to-text, always editable)
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedFacility) {
      setFacilityId(preselectedFacility.facility_id);
      setLatitude(preselectedFacility.latitude);
      setLongitude(preselectedFacility.longitude);
      setLocationLabel(preselectedFacility.name);
      if (preselectedFacility.category === 'WAREHOUSE') {
        setCategory('RESOURCE_SHORTAGE');
      } else if (preselectedFacility.category === 'HOSPITAL') {
        setCategory('HOSPITAL_STATUS');
      } else if (preselectedFacility.category === 'RELIEF_SHELTER') {
        setCategory('SHELTER_STATUS');
      }
      onClearPreselectedFacility?.();
    }
  }, [preselectedFacility, onClearPreselectedFacility]);

  const isResourceCategory =
    category === 'RESOURCE_SHORTAGE' ||
    category === 'HOSPITAL_STATUS' ||
    category === 'SHELTER_STATUS';

  const handleFacilityChange = (id: string) => {
    setFacilityId(id);
    const fac = facilities.find((f) => f.facility_id === id);
    if (fac) {
      setLatitude(fac.latitude);
      setLongitude(fac.longitude);
      setLocationLabel(fac.name);
    }
  };

  const handleUseGps = () => {
    if (!('geolocation' in navigator)) {
      setGpsNotice('GNSS/GPS API is unavailable in this browser; pick a point on the offline map.');
      return;
    }
    setGpsNotice('Acquiring device GNSS position…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(5)));
        setLongitude(Number(pos.coords.longitude.toFixed(5)));
        setLocationLabel('Device GPS Coordinates');
        setGpsNotice(`Locked GPS (±${Math.round(pos.coords.accuracy)}m)`);
      },
      () => {
        setGpsNotice(
          'GNSS permission denied or unavailable indoors. Use the offline map picker below.'
        );
      },
      { enableHighAccuracy: true, timeout: 4500 }
    );
  };

  const handleVoiceDictation = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNote(
        'Browser speech recognition is unavailable offline on this device. Type the description directly.'
      );
      return;
    }

    if (isListening) return;
    setIsListening(true);
    setVoiceNote('Listening… speak short operational details and review text before submitting.');

    const recognition = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setVoiceNote('Transcript appended. Verify accuracy before saving.');
      }
    };
    recognition.onerror = () => {
      setVoiceNote('Voice capture failed or requires online speech service on this browser.');
    };
    recognition.onend = () => {
      setIsListening(false);
    };
    recognition.start();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(null);

    const selectedFac = facilities.find((f) => f.facility_id === facilityId);
    const resourcePayload = isResourceCategory
      ? {
          facility_id: selectedFac?.facility_id || 'FIELD-LOC',
          facility_name: selectedFac?.name || locationLabel,
          resource_type: resourceType,
          available_quantity: Number(availableQty),
          required_quantity: Number(requiredQty),
          unit: RESOURCE_META[resourceType].defaultUnit,
          availability_status: availabilityStatus,
        }
      : undefined;

    const observedAt = new Date().toISOString();
    const validation = validateReportInput({
      incident_type: category,
      title,
      description,
      latitude,
      longitude,
      location_label: locationLabel,
      facility_id: facilityId || undefined,
      severity,
      observed_at: observedAt,
      resource: resourcePayload,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSaving(true);

    try {
      const reportId = generateReportId(isResourceCategory ? 'RES' : 'R');
      const newReport: ResqReport = {
        report_id: reportId,
        incident_type: category,
        title: title.trim(),
        description: description.trim(),
        latitude: Number(latitude),
        longitude: Number(longitude),
        location_label: locationLabel.trim(),
        facility_id: facilityId || undefined,
        severity,
        sync_status: 'PENDING',
        verification_status: 'UNREVIEWED',
        observed_at: observedAt,
        created_at: observedAt,
        last_updated_at: observedAt,
        reporter_id: session.userId,
        reporter_name: session.name,
        reporter_role: session.role,
        device_id: session.deviceId,
        origin_device_id: session.deviceId,
        source_type: 'FIELD_LOCAL',
        hop_count: 0,
        ttl: 4,
        version: 1,
        schema_version: 1,
        retry_count: 0,
        resource: resourcePayload,
        audit_trail: [
          {
            event_id: `AUD-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
            report_id: reportId,
            actor_id: session.userId,
            actor_name: session.name,
            actor_role: session.role,
            action: 'CREATED_LOCAL',
            note: `Saved locally on ${session.deviceId} (${isOffline ? 'offline' : 'online'}).`,
            timestamp: observedAt,
          },
        ],
      };

      // Mandatory offline-first invariant: commit to IndexedDB BEFORE reporting UI success
      await localDb.saveReportWithOutbox(newReport, true);

      setTitle('');
      setDescription('');
      setSavedNotice(
        isOffline
          ? `Saved locally (${reportId}). Preserved in persistent outbox until connectivity returns.`
          : `Saved locally (${reportId}) and queued for immediate server sync.`
      );
      onReportSaved(newReport, !isOffline);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Structured Field Report
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Reports persist to local IndexedDB outbox before any network attempt.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
          Device: {session.deviceId} · {session.userId}
        </span>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{savedNotice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Core Classification & Details */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <label
              htmlFor="report-category"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Incident or Resource Category
            </label>
            <select
              id="report-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as IncidentCategory)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {Object.entries(INCIDENT_CATEGORY_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Severity Level
            </span>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as SeverityLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSeverity(lvl)}
                  className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors ${
                    severity === lvl
                      ? lvl === 'CRITICAL'
                        ? 'border-red-600 bg-red-600 text-white'
                        : lvl === 'HIGH'
                          ? 'border-orange-600 bg-orange-600 text-white'
                          : lvl === 'MEDIUM'
                            ? 'border-amber-500 bg-amber-500 text-slate-950'
                            : 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="report-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Report Headline
            </label>
            <input
              id="report-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Bridge approach blocked / Warehouse A food packets exhausted"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            {errors.title && (
              <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.title}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="report-desc"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Field Observations &amp; Operational Notes
              </label>
              <button
                type="button"
                onClick={handleVoiceDictation}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {isListening ? (
                  <MicOff className="h-3.5 w-3.5 text-red-600" />
                ) : (
                  <Mic className="h-3.5 w-3.5" />
                )}
                <span>{isListening ? 'Listening…' : 'Dictate Draft'}</span>
              </button>
            </div>
            <textarea
              id="report-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe exact blockage, water depth, facility condition, or immediate need…"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            {voiceNote && (
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{voiceNote}</p>
            )}
            {errors.description && (
              <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.description}
              </p>
            )}
          </div>

          {isResourceCategory && (
            <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                Structured Resource &amp; Capacity Status
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="resource-type"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Resource Type
                  </label>
                  <select
                    id="resource-type"
                    value={resourceType}
                    onChange={(e) => setResourceType(e.target.value as ResourceType)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    {Object.entries(RESOURCE_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label} ({meta.defaultUnit})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="avail-status"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Availability Status
                  </label>
                  <select
                    id="avail-status"
                    value={availabilityStatus}
                    onChange={(e) => setAvailabilityStatus(e.target.value as AvailabilityStatus)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="EXHAUSTED">Exhausted (0 remaining)</option>
                    <option value="LOW">Low Reserve</option>
                    <option value="LIMITED">Limited</option>
                    <option value="AVAILABLE">Available</option>
                    <option value="UNAVAILABLE">Unavailable / Damaged</option>
                    <option value="REQUEST_SUBMITTED">Request Submitted</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="avail-qty"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Available ({RESOURCE_META[resourceType].defaultUnit})
                  </label>
                  <input
                    id="avail-qty"
                    type="number"
                    min={0}
                    value={availableQty}
                    onChange={(e) => setAvailableQty(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
                  />
                  {errors.available_quantity && (
                    <p className="mt-1 text-xs text-red-600">{errors.available_quantity}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="req-qty"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Needed ({RESOURCE_META[resourceType].defaultUnit})
                  </label>
                  <input
                    id="req-qty"
                    type="number"
                    min={0}
                    value={requiredQty}
                    onChange={(e) => setRequiredQty(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
                  />
                  {errors.required_quantity && (
                    <p className="mt-1 text-xs text-red-600">{errors.required_quantity}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Facility / Waypoint Coordinates & Submit */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <label
              htmlFor="facility-select"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Predefined Facility (Optional)
            </label>
            <select
              id="facility-select"
              value={facilityId}
              onChange={(e) => handleFacilityChange(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">Custom Map Waypoint / Road Segment</option>
              {facilities.map((fac) => (
                <option key={fac.facility_id} value={fac.facility_id}>
                  {fac.name} ({fac.facility_id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="location-label"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Location Name / Landmark
            </label>
            <input
              id="location-label"
              type="text"
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            {errors.location_label && (
              <p className="mt-1 text-xs text-red-600">{errors.location_label}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="lat-input"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Latitude
              </label>
              <input
                id="lat-input"
                type="number"
                step="0.00001"
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value))}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label
                htmlFor="lng-input"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Longitude
              </label>
              <input
                id="lng-input"
                type="number"
                step="0.00001"
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value))}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          {errors.coordinates && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {errors.coordinates}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleUseGps}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Use Device GPS</span>
            </button>
            <button
              type="button"
              onClick={() => setShowMapPicker((v) => !v)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              {showMapPicker ? 'Hide Map Picker' : 'Pick on Offline Map'}
            </button>
          </div>
          {gpsNotice && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{gpsNotice}</p>
          )}

          {showMapPicker && (
            <OfflineMap
              facilities={facilities}
              reports={reports}
              isDark={isDark}
              pickMode
              compactHeight
              pickedCoords={{ lat: latitude, lng: longitude }}
              onPickCoords={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
                if (!facilityId) {
                  setLocationLabel(`Offline Map Waypoint (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
                }
              }}
            />
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>
                {saving
                  ? 'Saving Locally…'
                  : isOffline
                    ? 'Save Report Offline (Outbox)'
                    : 'Save Locally & Sync'}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
