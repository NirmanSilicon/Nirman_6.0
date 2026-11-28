"use client";

/**
 * Liquid Transition — Vector Vesper (adapted for Rail-Pulse Dark/Light Theme)
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License.
 */
import React, { useEffect, useRef, useState } from "react";
import { useRailStore } from "../../../stores/useRailStore";

type TransitionDirection = "top-to-bottom" | "bottom-to-top";

const TRANSITION_DURATION = 460;
const HOLD_DURATION = 40;
const REVEAL_START_TIME = TRANSITION_DURATION + HOLD_DURATION;
const TOTAL_DURATION = REVEAL_START_TIME + TRANSITION_DURATION;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function getPathData(direction: TransitionDirection, elapsed: number): string {
  const steps = 24;
  const points: string[] = [];

  if (elapsed < REVEAL_START_TIME) {
    const p = Math.max(0, Math.min(elapsed / TRANSITION_DURATION, 1.0));
    const eased = easeInOutCubic(p);
    if (eased <= 0) return "";
    if (eased >= 1.0) return "M 0 0 L 100 0 L 100 100 L 0 100 Z";

    const bulge = Math.sin(eased * Math.PI) * 16.0;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const pos = eased * 100 + Math.sin(u * Math.PI * 2.0) * bulge;
      points.push(
        direction === "top-to-bottom" ? `${u * 100} ${pos}` : `${u * 100} ${100 - pos}`
      );
    }

    return direction === "top-to-bottom"
      ? `M 0 0 ${points.map((pt) => `L ${pt}`).join(" ")} L 100 0 Z`
      : `M 0 100 ${points.map((pt) => `L ${pt}`).join(" ")} L 100 100 Z`;
  }

  const p = Math.max(
    0,
    Math.min((elapsed - REVEAL_START_TIME) / TRANSITION_DURATION, 1.0)
  );
  const eased = easeInOutCubic(p);
  if (eased >= 1.0) return "";

  const bulge = Math.sin(eased * Math.PI) * 16.0;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const pos = eased * 100 + Math.sin(u * Math.PI * 2.0) * bulge;
    points.push(
      direction === "top-to-bottom" ? `${u * 100} ${pos}` : `${u * 100} ${100 - pos}`
    );
  }

  return direction === "top-to-bottom"
    ? `M 0 100 ${points.map((pt) => `L ${pt}`).join(" ")} L 100 100 Z`
    : `M 0 0 ${points.map((pt) => `L ${pt}`).join(" ")} L 100 0 Z`;
}

export const LiquidTransition: React.FC = () => {
  const { themeWaveNonce, targetWaveTheme, commitTheme } = useRailStore();
  const [isTransitioning, setIsTransitioning] = useState(false);

  const pathRef = useRef<SVGPathElement | null>(null);
  const animFrameId = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const midpointCommittedRef = useRef(false);

  useEffect(() => {
    if (themeWaveNonce === 0) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      commitTheme(targetWaveTheme);
      return;
    }

    if (animFrameId.current !== null) {
      cancelAnimationFrame(animFrameId.current);
    }

    const direction: TransitionDirection =
      targetWaveTheme === "dark" ? "top-to-bottom" : "bottom-to-top";

    midpointCommittedRef.current = false;
    startTimeRef.current = performance.now();
    setIsTransitioning(true);

    const animate = (now: number) => {
      const elapsed = now - startTimeRef.current;

      if (elapsed >= REVEAL_START_TIME && !midpointCommittedRef.current) {
        midpointCommittedRef.current = true;
        commitTheme(targetWaveTheme);
      }

      if (pathRef.current) {
        pathRef.current.setAttribute("d", getPathData(direction, elapsed));
      }

      if (elapsed < TOTAL_DURATION) {
        animFrameId.current = requestAnimationFrame(animate);
      } else {
        if (pathRef.current) pathRef.current.setAttribute("d", "");
        setIsTransitioning(false);
        animFrameId.current = null;
      }
    };

    animFrameId.current = requestAnimationFrame(animate);

    return () => {
      if (animFrameId.current !== null) {
        cancelAnimationFrame(animFrameId.current);
        animFrameId.current = null;
      }
    };
  }, [themeWaveNonce, targetWaveTheme, commitTheme]);

  const fill = targetWaveTheme === "dark" ? "#121212" : "#FAF9F6";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={`fixed inset-0 z-[9999] w-full h-full pointer-events-none ${
        isTransitioning ? "block" : "hidden"
      }`}
    >
      <path ref={pathRef} fill={fill} />
    </svg>
  );
};

export default LiquidTransition;
