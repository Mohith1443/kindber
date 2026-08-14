import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { logEvent } from "../../../../../../packages/event-engine";
import { authenticate } from "../../../../../auth";
import { z } from "zod";

const prisma = new PrismaClient();

const CreateEntitySchema = z.object({
  entityTypeId: z.string().uuid(),
  initialStateId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  const envId = await authenticate(req);
  if (!envId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const json = await req.json();
    const { entityTypeId, initialStateId } = CreateEntitySchema.parse(json);

    // Verify entity type belongs to this environment
    const entityType = await prisma.entityType.findUnique({
      where: { id: entityTypeId }
    });

    if (!entityType || entityType.environmentId !== envId) {
       return NextResponse.json({ error: "Entity Type not found in your environment" }, { status: 404 });
    }

    const entity = await prisma.$transaction(async (tx) => {
      const e = await tx.entity.create({
        data: {
          entityTypeId,
          stateId: initialStateId,
        },
      });

      await tx.entitySnapshot.create({
        data: {
          entityId: e.id,
          stateId: initialStateId,
          version: 1,
        },
      });

      return e;
    });

    await logEvent({
      entityId: entity.id,
      type: "ENTITY_CREATED",
      newState: initialStateId,
      metadata: { action: "create" }
    });

    return NextResponse.json(entity, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
