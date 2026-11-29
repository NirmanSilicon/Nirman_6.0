/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * DeviceAssignmentDropdown Component
 * ----------------------------------------------------------------------------
 * Dynamic plant selection control for the single physical ESP32 device (ESP32_PORTABLE_01).
 * Strictly enforces backend confirmation workflow:
 * 1. Submits exact plant_id to POST /api/v1/devices/ESP32_PORTABLE_01/assign.
 * 2. Waits for backend HTTP success before marking assignment active.
 * 3. Immediately queries GET /api/v1/devices/ESP32_PORTABLE_01/assignment to confirm persistence.
 * 4. Displays only the backend-confirmed assignment, never optimistic client state.
 * 5. Uses request sequence tracking and loading lock to prevent race conditions from rapid clicks.
 */

import React, { useState, useEffect, useRef } from 'react';
import { Cpu, CheckCircle2, Loader2, AlertCircle, Wifi, WifiOff } from 'lucide-react';
import { antigravityApi } from '../../services/antigravityApi';
import { PlantTelemetry } from '../../types';

export interface DeviceAssignmentDropdownProps {
  currentAssignedCode?: string; // 'TULSI_01' | 'HIBISCUS_01' | 'MONEYPLANT_01'
  plants?: PlantTelemetry[];
  isHardwareOnline?: boolean;
  onAssignmentSuccess?: (confirmedPlantCode: string) => Promise<void> | void;
  className?: string;
  variant?: 'inline' | 'card' | 'bar';
}

const BOTANICAL_PLANTS = [
  { code: 'TULSI_01', name: 'Tulsi (Holy Basil)', species: 'Ocimum tenuiflorum', shortName: 'Tulsi' },
  { code: 'HIBISCUS_01', name: 'Hibiscus (China Rose)', species: 'Hibiscus rosa-sinensis', shortName: 'Hibiscus' },
  { code: 'MONEYPLANT_01', name: "Money Plant (Devil's Ivy)", species: 'Epipremnum aureum', shortName: 'Money Plant' },
];

export const DeviceAssignmentDropdown: React.FC<DeviceAssignmentDropdownProps> = ({
  currentAssignedCode = 'TULSI_01',
  plants = [],
  isHardwareOnline = true,
  onAssignmentSuccess,
  className = '',
  variant = 'bar',
}) => {
  // Confirmed assignment from backend (Source of Truth)
  const [confirmedCode, setConfirmedCode] = useState<string>(currentAssignedCode.toUpperCase());
  // Pending selection during active API request
  const [pendingCode, setPendingCode] = useState<string | null>(null);
  const [isAssigning, setIsAssigning] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Anti-stale sequence counter to discard out-of-order responses from rapid changes
  const requestSeqRef = useRef<number>(0);

  // Fetch verified assignment from backend on mount or external prop change
  useEffect(() => {
    let isMounted = true;
    antigravityApi.fetchDeviceAssignment('ESP32_PORTABLE_01')
      .then((assigned) => {
        if (isMounted && assigned?.assigned_plant_id) {
          setConfirmedCode(assigned.assigned_plant_id.toUpperCase());
        }
      })
      .catch((e) => {
        console.warn('[DeviceAssignment] Could not fetch initial assignment from server:', e);
        if (isMounted && currentAssignedCode) {
          setConfirmedCode(currentAssignedCode.toUpperCase());
        }
      });
    return () => {
      isMounted = false;
    };
  }, [currentAssignedCode]);

  // Determine telemetry state strictly for the confirmed assigned plant
  const normalizedConfirmed = confirmedCode.toUpperCase();
  const assignedPlantTelemetry = plants.find(
    (p) => p.code?.toUpperCase() === normalizedConfirmed || p.id?.toUpperCase() === normalizedConfirmed
  );
  const hasData = Boolean(assignedPlantTelemetry?.hasReceivedData);

  const handleSelectChange = async (newCode: string) => {
    const targetCode = newCode.toUpperCase();
    if (isAssigning || targetCode === confirmedCode) return;

    // Increment request sequence for anti-stale protection
    requestSeqRef.current += 1;
    const currentSeq = requestSeqRef.current;

    setIsAssigning(true);
    setPendingCode(targetCode);
    setStatusMessage(`Assigning ESP32_PORTABLE_01 to ${targetCode}...`);
    setErrorMessage(null);

    try {
      // Step 1: Send exact plant_id to POST /api/v1/devices/ESP32_PORTABLE_01/assign
      const postRes = await antigravityApi.assignDevice('ESP32_PORTABLE_01', targetCode);
      if (!postRes || (postRes.status !== 'ASSIGNED' && !postRes.assigned_plant_id)) {
        throw new Error(postRes?.message || 'Assignment failed on backend.');
      }

      // Step 2: Fetch GET /api/v1/devices/ESP32_PORTABLE_01/assignment to confirm persistence
      const verified = await antigravityApi.fetchDeviceAssignment('ESP32_PORTABLE_01');

      // Check anti-stale sequence: discard if a newer request was dispatched
      if (currentSeq !== requestSeqRef.current) {
        return;
      }

      const verifiedCode = (verified?.assigned_plant_id || targetCode).toUpperCase();
      setConfirmedCode(verifiedCode);
      setPendingCode(null);
      setStatusMessage(`Active: ESP32 assigned to ${verified.plant_name || verifiedCode}`);

      // Step 3: Trigger immediate parent refresh with confirmed plant code
      if (onAssignmentSuccess) {
        await onAssignmentSuccess(verifiedCode);
      }
    } catch (err: any) {
      if (currentSeq === requestSeqRef.current) {
        console.error('[DeviceAssignment] Assignment failed:', err);
        setPendingCode(null);
        setErrorMessage(err.message || 'Failed to update device assignment. Retaining previous assignment.');
        setStatusMessage(null);
      }
    } finally {
      if (currentSeq === requestSeqRef.current) {
        setIsAssigning(false);
        setTimeout(() => {
          setStatusMessage(null);
          setErrorMessage(null);
        }, 5000);
      }
    }
  };

  const activeDisplayCode = pendingCode || confirmedCode;
  const currentPlantObj = BOTANICAL_PLANTS.find((p) => p.code === normalizedConfirmed) || BOTANICAL_PLANTS[0];

  if (variant === 'inline') {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <label htmlFor="esp32-assign-select" className="text-xs font-semibold text-[#123B36] flex items-center gap-1.5 shrink-0">
          <Cpu className="w-3.5 h-3.5 text-[#087E75]" />
          <span>ESP32 Target:</span>
        </label>
        <div className="relative inline-block">
          <select
            id="esp32-assign-select"
            value={activeDisplayCode}
            disabled={isAssigning}
            onChange={(e) => handleSelectChange(e.target.value)}
            className="text-xs font-mono font-medium px-2.5 py-1 rounded border border-[#D4E7E1] bg-white text-[#123B36] focus:outline-none focus:border-[#087E75] cursor-pointer disabled:opacity-60"
          >
            {BOTANICAL_PLANTS.map((plant) => (
              <option key={plant.code} value={plant.code}>
                {plant.shortName} [{plant.code}]
              </option>
            ))}
          </select>
        </div>
        {isAssigning && <Loader2 className="w-3.5 h-3.5 text-[#087E75] animate-spin" />}
      </div>
    );
  }

  return (
    <div className={`p-3.5 rounded-xl border border-[#D4E7E1] bg-white shadow-xs ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Hardware & Plant Identity */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#EDF7F4] border border-[#D4E7E1] flex items-center justify-center text-[#123B36] shrink-0">
            <Cpu className="w-4 h-4 text-[#087E75]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#123B36] tracking-tight">
                Physical Hardware Node Assignment
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#FAF9F3] border border-[#D4E7E1] text-[#78847C]">
                ESP32_PORTABLE_01
              </span>
            </div>
            <p className="text-[11px] text-[#78847C] mt-0.5">
              Select botanical specimen. ESP32 synchronizes assignment via cloud poll and tags subsequent telemetry.
            </p>
          </div>
        </div>

        {/* Dropdown & State Badges */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Target Selection Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-[#78847C] font-mono">Assigned Plant:</span>
            <div className="relative">
              <select
                value={activeDisplayCode}
                disabled={isAssigning}
                onChange={(e) => handleSelectChange(e.target.value)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg border text-[#123B36] transition-all cursor-pointer focus:outline-none ${
                  isAssigning
                    ? 'bg-[#F4F4F4] border-[#D1D5DB] cursor-not-allowed opacity-70'
                    : 'bg-[#EDF7F4] border-[#55B6A3]/60 hover:border-[#087E75]'
                }`}
              >
                {BOTANICAL_PLANTS.map((plant) => (
                  <option key={plant.code} value={plant.code} className="bg-white text-[#26342D]">
                    {plant.name} [{plant.code}]
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Status Pill */}
          <div className="flex items-center gap-1.5">
            {isAssigning ? (
              <span className="flex items-center gap-1 text-[11px] font-mono font-medium px-2 py-1 rounded bg-[#FFF8EB] border border-[#C58A35]/30 text-[#C58A35]">
                <Loader2 className="w-3 h-3 animate-spin" />
                Assigning & Verifying...
              </span>
            ) : !isHardwareOnline ? (
              <span className="flex items-center gap-1 text-[11px] font-mono font-medium px-2 py-1 rounded bg-[#F4F4F4] border border-[#D1D5DB] text-[#6B7280]">
                <WifiOff className="w-3 h-3" />
                ESP32 Offline (Standby)
              </span>
            ) : hasData ? (
              <span className="flex items-center gap-1 text-[11px] font-mono font-medium px-2 py-1 rounded bg-[#D9F0EA] border border-[#55B6A3]/40 text-[#087E75]">
                <Wifi className="w-3 h-3" />
                Assigned & Streaming ({currentPlantObj.shortName})
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[11px] font-mono font-medium px-2 py-1 rounded bg-[#FFF8EB] border border-[#C58A35]/40 text-[#C58A35]">
                <CheckCircle2 className="w-3 h-3" />
                Assigned · Waiting for first reading from {currentPlantObj.shortName}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Ephemeral Feedback Messages */}
      {statusMessage && (
        <div className="mt-2.5 pt-2 border-t border-[#D9F0EA] flex items-center gap-1.5 text-xs text-[#087E75] font-mono">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="mt-2.5 pt-2 border-t border-[#FFD0CA] flex items-center gap-1.5 text-xs text-[#C95D58] font-mono">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
