import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { logEvent } from "../../../../../packages/event-engine";
import { authenticate } from "../../../../auth";

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  const envId = await authenticate(req);
  if (!envId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const searchParams = req.nextUrl.searchParams;
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");
  const skip = (page - 1) * limit;
  const entityId = searchParams.get("entityId");

  const whereClause = entityId ? { entityId } : {};

  const events = await prisma.event.findMany({
    where: whereClause,
    orderBy: { timestamp: "desc" },
    skip,
    take: limit,
  });

  return NextResponse.json({ data: events, page, limit });
}

export async function POST(req: NextRequest) {
  const envId = await authenticate(req);
  if (!envId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { entityId, type, previousState, newState, metadata, idempotencyKey } = await req.json();

    const event = await logEvent({
      entityId,
      type,
      previousState,
      newState,
      metadata,
      idempotencyKey,
    });

    return NextResponse.json(event, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
