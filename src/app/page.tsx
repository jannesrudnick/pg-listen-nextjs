'use client';
import { useLiveDatabase } from "@/components/useLiveDatabase";
import { useState } from "react";

export default function Test() {
  const [events, setEvents] = useState<string[]>([]);

  useLiveDatabase({ onMessage: (data) => {
    setEvents(prev => [...prev, JSON.stringify(data)]);
  }});

  return (
    <div className="mt-4 p-4">
      <div className="text-xs text-muted-foreground mb-2">Live DB events (SSE via /api/events)</div>
      <div className="border rounded p-2 h-32 overflow-auto text-xs font-mono bg-muted/30">
        {events.map((e, i) => (
          <div key={i}>{e}</div>
        ))}
      </div>
    </div>
  )
}