"use client";
import { useState } from "react";
import { TrackingTimeline } from "../components/TrackingTimeline";

export default function Home() {
  const [apiKey, setApiKey] = useState("");
  const [envId, setEnvId] = useState("");
  const [entityTypeId, setEntityTypeId] = useState("");
  const [workflowId, setWorkflowId] = useState("");
  const [stateIds, setStateIds] = useState<{start: string, end: string}>({ start: "", end: "" });

  const [entityId, setEntityId] = useState("");
  const [version, setVersion] = useState(1);
  const [status, setStatus] = useState("Idle");

  const setupDemo = async () => {
    setStatus("Setting up demo data (Organization, Project, Environment, EntityType)...");
    const res = await fetch('/api/dev/setup', { method: 'POST' });
    const data = await res.json();
    if (res.ok) {
      setApiKey(data.apiKey);
      setEnvId(data.environment.id);
      setEntityTypeId(data.entityType.id);
      setStatus("Setup complete! Now create a workflow. Using generated API Key for auth.");
    } else {
      setStatus("Setup failed: " + data.error);
    }
  };

  const createWorkflow = async () => {
    setStatus("Creating workflow...");
    const res = await fetch('/api/v1/workflows', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: "Order Fulfillment",
        states: [
          { name: "PENDING" },
          { name: "SHIPPED", isTerminal: true }
        ]
      })
    });
    const data = await res.json();
    if (res.ok) {
      setWorkflowId(data.id);
      const pendingState = data.states.find((s: any) => s.name === "PENDING").id;
      const shippedState = data.states.find((s: any) => s.name === "SHIPPED").id;
      setStateIds({ start: pendingState, end: shippedState });

      await fetch('/api/dev/transition-setup', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({
           workflowId: data.id,
           name: "ship_order",
           fromStateId: pendingState,
           toStateId: shippedState
         })
      });

      setStatus("Workflow created with transition PENDING -> SHIPPED.");
    } else {
      setStatus("Failed to create workflow: " + data.error);
    }
  };

  const createEntity = async () => {
    setStatus("Creating entity...");
    const res = await fetch('/api/v1/entities', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entityTypeId,
        initialStateId: stateIds.start
      })
    });
    const data = await res.json();
    if (res.ok) {
      setEntityId(data.id);
      setVersion(1);
      setStatus(`Entity ${data.id} created in PENDING state.`);
    } else {
      setStatus("Failed to create entity: " + data.error);
    }
  };

  const transitionEntity = async () => {
    setStatus("Transitioning entity...");
    const res = await fetch(`/api/v1/entities/${entityId}/transitions`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetStateId: stateIds.end,
        transitionName: "ship_order",
        expectedVersion: version,
        idempotencyKey: `ship-${Date.now()}`
      })
    });
    const data = await res.json();
    if (res.ok) {
      setVersion(data.event.metadata.version);
      setStatus("Transition successful!");
    } else {
      setStatus("Transition failed: " + data.error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8 text-black">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold">FlowTrack Developer Console</h1>
          <p className="text-gray-600 mt-2">First five minutes: build a workflow, create an entity, send an event.</p>
        </div>
        <div className="bg-white p-6 rounded-lg border shadow-sm">
          <h2 className="text-xl font-semibold mb-4">1. Setup Base Infrastructure</h2>
          <button onClick={setupDemo} disabled={!!envId} className="bg-indigo-600 text-white px-4 py-2 rounded disabled:opacity-50">Setup Demo Org & Env</button>
        </div>
        <div className={`bg-white p-6 rounded-lg border shadow-sm ${!envId ? 'opacity-50 pointer-events-none' : ''}`}>
          <h2 className="text-xl font-semibold mb-4">2. Create Workflow</h2>
          <button onClick={createWorkflow} disabled={!!workflowId} className="bg-indigo-600 text-white px-4 py-2 rounded disabled:opacity-50">Create Workflow</button>
        </div>
        <div className={`bg-white p-6 rounded-lg border shadow-sm ${!workflowId ? 'opacity-50 pointer-events-none' : ''}`}>
          <h2 className="text-xl font-semibold mb-4">3. Create Entity</h2>
          <button onClick={createEntity} disabled={!!entityId} className="bg-indigo-600 text-white px-4 py-2 rounded disabled:opacity-50">Create Entity</button>
        </div>
        <div className={`bg-white p-6 rounded-lg border shadow-sm ${!entityId ? 'opacity-50 pointer-events-none' : ''}`}>
          <h2 className="text-xl font-semibold mb-4">4. Send Transition Event</h2>
          <button onClick={transitionEntity} className="bg-green-600 text-white px-4 py-2 rounded">Transition to Shipped</button>
        </div>
        <div className="bg-blue-50 p-4 rounded border text-blue-800">
          <strong>Status:</strong> {status}
        </div>
        {entityId && (
          <div className="mt-8">
            <h2 className="text-xl font-semibold mb-4">5. Embedded TrackingTimeline Component</h2>
            <TrackingTimeline entityId={entityId} apiKey={apiKey} />
          </div>
        )}
      </div>
    </div>
  );
}
