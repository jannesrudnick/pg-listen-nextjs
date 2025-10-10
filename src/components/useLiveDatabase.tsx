'use client';
import { useEffect } from "react";

type ChangePayload = {
  table: string,
  row: {
    id: string,
    [key: string]: any,
  },
  id: string,
  color?: string,
}

export const useLiveDatabase = ({ sessionId, channel = 'row_changes', onMessage }: { sessionId: string, channel?: string, onMessage: (data: ChangePayload) => void }) => {
  useEffect(() => {
    const eventSource = new EventSource(`/api/events?sessionId=${sessionId}&channel=${channel}`);
    
    eventSource.onmessage = (e) => {
      try {
        console.log('message event', e.data);
        const data = JSON.parse(e.data || '{}');
        onMessage(data);
      } catch (error) {
        console.log('error while parsing message data', error);
      }
    };

    eventSource.onerror = () => {
      console.log('error while fetching events');
    };

    eventSource.onopen = () => {
      console.log('event source opened');
    };

    return () => {
      console.log('closing event source');
      eventSource.close();
    };
  }, [sessionId, channel, onMessage]);
}