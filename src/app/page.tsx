'use client';
import { useLiveDatabase } from "@/components/useLiveDatabase";
import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";

export default function Test() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("sessionId") || "1";
  const [events, setEvents] = useState<string[]>([]);

  const onMessage = useCallback((data: any) => {
    setEvents(prev => [...prev, JSON.stringify(data)]);
  }, [])
  useLiveDatabase({ sessionId, channel: "test_channel", onMessage });

  return ( 
    <div className="mt-4 p-4">
      <div className="text-xs text-muted-foreground mb-2">Live DB events (SSE via /api/events)</div>
      <div className="text-xs text-muted-foreground mb-2">Session ID: {sessionId}</div>
      <div className="border rounded p-2 h-32 overflow-auto text-xs font-mono bg-muted/30">
        {events.map((e, i) => (
          <div key={i}>{e}</div>
        ))}
      </div>
    </div>
  )
}