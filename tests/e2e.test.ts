import { describe, it, expect, beforeAll } from "vitest";
import axios from "axios";

const BASE_URL = "http://localhost:3000/api";
let apiKey = "";
let envId = "";
let entityTypeId = "";
let workflowId = "";
let statePendingId = "";
let stateShippedId = "";
let entityId = "";

describe("E2E API Flow", () => {
  beforeAll(async () => {
    // 1. Setup Demo Env via dev endpoint
    const res = await axios.post(`${BASE_URL}/dev/setup`);
    expect(res.status).toBe(200);
    apiKey = res.data.apiKey;
    envId = res.data.environment.id;
    entityTypeId = res.data.entityType.id;
  });

  it("should create a workflow", async () => {
    const payload = {
      name: "E2E Test Workflow",
      states: [
        { name: "PENDING" },
        { name: "SHIPPED", isTerminal: true }
      ]
    };

    const res = await axios.post(`${BASE_URL}/v1/workflows`, payload, {
      headers: { Authorization: `Bearer ${apiKey}` }
    });

    expect(res.status).toBe(201);
    workflowId = res.data.id;
    statePendingId = res.data.states.find((s: any) => s.name === "PENDING").id;
    stateShippedId = res.data.states.find((s: any) => s.name === "SHIPPED").id;

    // Create transition mapping
    await axios.post(`${BASE_URL}/dev/transition-setup`, {
        workflowId,
        name: "ship_order",
        fromStateId: statePendingId,
        toStateId: stateShippedId
    });
  });

  it("should create an entity", async () => {
    const payload = {
      entityTypeId,
      initialStateId: statePendingId
    };
    const res = await axios.post(`${BASE_URL}/v1/entities`, payload, {
      headers: { Authorization: `Bearer ${apiKey}` }
    });

    expect(res.status).toBe(201);
    expect(res.data.id).toBeDefined();
    entityId = res.data.id;
  });

  it("should transition the entity", async () => {
    const payload = {
      targetStateId: stateShippedId,
      transitionName: "ship_order",
      expectedVersion: 1,
      idempotencyKey: `test-e2e-${Date.now()}`
    };

    const res = await axios.post(`${BASE_URL}/v1/entities/${entityId}/transitions`, payload, {
      headers: { Authorization: `Bearer ${apiKey}` }
    });

    expect(res.status).toBe(200);
    expect(res.data.entity.stateId).toBe(stateShippedId);
    expect(res.data.event).toBeDefined();
  });

  it("should verify the timeline contains the transition event", async () => {
    const res = await axios.get(`${BASE_URL}/v1/entities/${entityId}/timeline`, {
      headers: { Authorization: `Bearer ${apiKey}` }
    });

    expect(res.status).toBe(200);
    const events = res.data.data;

    expect(events.length).toBeGreaterThanOrEqual(1);
    const transitionEvent = events.find((e: any) => e.type === "STATE_TRANSITION");
    expect(transitionEvent).toBeDefined();
    expect(transitionEvent.newState).toBe(stateShippedId);
  });
});
