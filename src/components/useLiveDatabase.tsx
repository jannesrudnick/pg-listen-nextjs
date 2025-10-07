'use client';
import { useEffect, useRef } from "react";

// Per-tab singleton EventSource to avoid duplicates in Strict Mode/HMR
const esHub: {
  es?: EventSource;
  refCount: number;
  handlers: Set<(e: MessageEvent) => void>;
} = { es: undefined, refCount: 0, handlers: new Set() };

export const useLiveDatabase = ({ onMessage }: { onMessage: (data: any) => void }) => {
  const handlerRef = useRef<((e: MessageEvent) => void) | null>(null);

  useEffect(() => {
    if (!esHub.es) {
      esHub.es = new EventSource('/api/events');
      esHub.es.onmessage = (e) => {
        for (const h of esHub.handlers) {
          try { h(e); } catch { }
        }
      };
      esHub.es.onerror = () => {
        console.log('error while fetching events');
      };
      esHub.es.onopen = () => {
        console.log('event source opened');
      };
    }

    handlerRef.current = (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        onMessage(data);
      } catch (error) {
        console.log('error while parsing message data', error);
      }
    };
    esHub.handlers.add(handlerRef.current);
    esHub.refCount += 1;

    return () => {
      if (handlerRef.current) {
        esHub.handlers.delete(handlerRef.current);
        handlerRef.current = null;
      }
      esHub.refCount -= 1;
      if (esHub.refCount <= 0 && esHub.es) {
        console.log('closing event source');
        esHub.es.close();
        esHub.es = undefined;
        esHub.handlers.clear();
        esHub.refCount = 0;
      }
    };
  }, [onMessage]);
}