import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { authenticate } from "../../../../../../auth";

const prisma = new PrismaClient();

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const envId = await authenticate(req);
  if (!envId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  // verify entity belongs to environment
  const entityCheck = await prisma.entity.findUnique({
      where: { id },
      include: { entityType: true }
  });
  if (!entityCheck || entityCheck.entityType.environmentId !== envId) {
     return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const searchParams = req.nextUrl.searchParams;
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");
  const skip = (page - 1) * limit;

  const events = await prisma.event.findMany({
    where: { entityId: id },
    orderBy: { timestamp: "asc" },
    skip,
    take: limit,
  });

  return NextResponse.json({ data: events, page, limit });
}
