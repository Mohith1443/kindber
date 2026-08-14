"use client";

import { useEffect, useState } from "react";

export function TrackingTimeline({ entityId, apiKey, baseUrl = "" }: { entityId: string, apiKey: string, baseUrl?: string }) {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchTimeline = async () => {
    try {
      setLoading(true);
      // Remove trailing slash if provided to safely construct URL
      const cleanBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
      const res = await fetch(`${cleanBaseUrl}/api/v1/entities/${entityId}/timeline`, {
        headers: { 'Authorization': `Bearer ${apiKey}` }
      });
      if (!res.ok) throw new Error("Failed to fetch timeline");
      const data = await res.json();
      setEvents(data.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (entityId && apiKey) fetchTimeline();
  }, [entityId, apiKey, baseUrl]);

  if (loading) return <div className="p-4 border rounded animate-pulse bg-gray-100">Loading timeline...</div>;
  if (error) return <div className="p-4 border rounded text-red-500 bg-red-50">Error: {error}</div>;
  if (events.length === 0) return <div className="p-4 border rounded text-gray-500">No events found for this entity.</div>;

  return (
    <div className="border rounded-lg p-6 bg-white shadow-sm">
      <h3 className="font-semibold text-lg mb-4">Tracking Timeline (Entity: {entityId})</h3>
      <div className="flex justify-end mb-4">
        <button onClick={fetchTimeline} className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded hover:bg-blue-200">
          Refresh
        </button>
      </div>
      <div className="relative border-l-2 border-blue-200 ml-3">
        {events.map((event, index) => (
          <div key={event.id} className="mb-8 ml-6">
            <span className="absolute flex items-center justify-center w-6 h-6 bg-blue-100 rounded-full -left-[13px] ring-4 ring-white">
              <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
            </span>
            <div className="flex flex-col">
              <span className="text-sm text-gray-500">{new Date(event.timestamp).toLocaleString()}</span>
              <h4 className="font-medium text-gray-900 mt-1">{event.type}</h4>
              <p className="text-sm text-gray-600 mt-1">
                {event.previousState ? `${event.previousState} → ` : ""}{event.newState}
              </p>
              {event.metadata && (
                <pre className="mt-2 text-xs bg-gray-50 p-2 rounded text-gray-700 overflow-x-auto">
                  {JSON.stringify(event.metadata, null, 2)}
                </pre>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
