import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { authenticate } from "../../../../../auth";

const prisma = new PrismaClient();

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const envId = await authenticate(req);
  if (!envId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const entity = await prisma.entity.findUnique({
    where: { id },
    include: {
      snapshots: { orderBy: { version: "desc" }, take: 1 },
      entityType: true,
    },
  });

  if (!entity || entity.entityType.environmentId !== envId) {
     return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(entity);
}
