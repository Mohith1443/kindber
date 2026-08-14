import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { executeTransition } from "../packages/workflow-engine";
import { logEvent } from "../packages/event-engine";

const prisma = new PrismaClient();

describe("Engine Tests", () => {
  let orgId, projId, envId, typeId, workflowId, statePending, stateShipped, transitionId;

  beforeAll(async () => {
    // Setup test data
    const org = await prisma.organization.create({ data: { name: "Test Org" } });
    const proj = await prisma.project.create({ data: { name: "Test Proj", organizationId: org.id } });
    const env = await prisma.environment.create({ data: { name: "Test Env", projectId: proj.id } });
    const type = await prisma.entityType.create({ data: { name: "TestType", environmentId: env.id } });

    orgId = org.id; projId = proj.id; envId = env.id; typeId = type.id;

    const wf = await prisma.workflow.create({
      data: {
        name: "Test Flow",
        environmentId: envId,
        states: {
          create: [{ name: "PENDING" }, { name: "SHIPPED", isTerminal: true }]
        }
      },
      include: { states: true }
    });

    workflowId = wf.id;
    statePending = wf.states.find(s => s.name === "PENDING")!.id;
    stateShipped = wf.states.find(s => s.name === "SHIPPED")!.id;

    const tr = await prisma.workflowTransition.create({
      data: {
        workflowId,
        name: "ship_it",
        fromStateId: statePending,
        toStateId: stateShipped
      }
    });
    transitionId = tr.id;
  });

  afterAll(async () => {
    // Clean up would go here, but DB is ephemeral for this test run in sandbox
  });

  it("should successfully log an event idempotently", async () => {
    const e1 = await prisma.entity.create({ data: { entityTypeId: typeId, stateId: statePending } });
    const event1 = await logEvent({
      entityId: e1.id,
      type: "TEST",
      newState: statePending,
      idempotencyKey: "idem-key-1"
    });

    const event2 = await logEvent({
      entityId: e1.id,
      type: "TEST",
      newState: statePending,
      idempotencyKey: "idem-key-1" // Same key
    });

    expect(event1.id).toBe(event2.id);
  });

  it("should successfully execute a valid transition", async () => {
    const entity = await prisma.entity.create({ data: { entityTypeId: typeId, stateId: statePending } });
    await prisma.entitySnapshot.create({ data: { entityId: entity.id, stateId: statePending, version: 1 } });

    const result = await executeTransition({
      entityId: entity.id,
      targetStateId: stateShipped,
      transitionName: "ship_it",
      expectedVersion: 1
    });

    expect(result.newVersion).toBe(2);
    expect(result.entity.stateId).toBe(stateShipped);
  });

  it("should fail on optimistic locking conflict", async () => {
    const entity = await prisma.entity.create({ data: { entityTypeId: typeId, stateId: statePending } });
    await prisma.entitySnapshot.create({ data: { entityId: entity.id, stateId: statePending, version: 2 } }); // Version is 2

    await expect(executeTransition({
      entityId: entity.id,
      targetStateId: stateShipped,
      transitionName: "ship_it",
      expectedVersion: 1 // Sending old version
    })).rejects.toThrow(/Optimistic locking failure/);
  });

  it("should fail to transition from a terminal state", async () => {
    // Shipped is terminal
    const entity = await prisma.entity.create({ data: { entityTypeId: typeId, stateId: stateShipped } });
    await prisma.entitySnapshot.create({ data: { entityId: entity.id, stateId: stateShipped, version: 1 } });

    await expect(executeTransition({
      entityId: entity.id,
      targetStateId: statePending,
      transitionName: "unship_it", // doesn't matter, terminal prevents it
      expectedVersion: 1
    })).rejects.toThrow(/Cannot transition from a terminal state/);
  });
});
