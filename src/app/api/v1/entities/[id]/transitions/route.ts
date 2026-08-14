import { NextRequest, NextResponse } from "next/server";
import { executeTransition } from "../../../../../../../packages/workflow-engine";
import { logEvent } from "../../../../../../../packages/event-engine";
import { authenticate } from "../../../../../../auth";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";

const prisma = new PrismaClient();

const TransitionSchema = z.object({
  targetStateId: z.string().uuid(),
  transitionName: z.string(),
  expectedVersion: z.number(),
  idempotencyKey: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const envId = await authenticate(req);
  if (!envId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id } = await params;

    // Verify entity belongs to environment
    const entityCheck = await prisma.entity.findUnique({
      where: { id },
      include: { entityType: true }
    });

    if (!entityCheck || entityCheck.entityType.environmentId !== envId) {
      return NextResponse.json({ error: "Entity not found" }, { status: 404 });
    }

    const json = await req.json();
    const { targetStateId, transitionName, expectedVersion, idempotencyKey } = TransitionSchema.parse(json);

    const result = await executeTransition({
      entityId: id,
      targetStateId,
      transitionName,
      expectedVersion,
    });

    const event = await logEvent({
      entityId: id,
      type: "STATE_TRANSITION",
      previousState: result.previousState.id,
      newState: targetStateId,
      metadata: { transitionName, version: result.newVersion },
      idempotencyKey,
    });

    return NextResponse.json({ entity: result.entity, event }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
