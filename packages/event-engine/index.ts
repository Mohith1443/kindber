import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function logEvent({
  entityId,
  type,
  previousState,
  newState,
  metadata = {},
  idempotencyKey,
}: {
  entityId: string;
  type: string;
  previousState?: string | null;
  newState: string;
  metadata?: any;
  idempotencyKey?: string;
}) {
  if (idempotencyKey) {
    const existing = await prisma.event.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      return existing; // idempotent
    }
  }

  return await prisma.event.create({
    data: {
      entityId,
      type,
      previousState,
      newState,
      metadata,
      idempotencyKey,
    },
  });
}
