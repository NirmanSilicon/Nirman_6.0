"use client";

import { useEffect, useRef } from "react";
import { createJsonViewer } from "../../../src/agent_x_shared/web/json-viewer.js";

export default function JsonViewer({ value, label = "Structured data" }: { value: unknown; label?: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = host.current;
    if (!target) return;
    target.replaceChildren(createJsonViewer(value, { label }));
    return () => target.replaceChildren();
  }, [value, label]);
  return <div ref={host} className="json-viewer-host" />;
}
