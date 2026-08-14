import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { authenticate } from "../../../../auth";

const prisma = new PrismaClient();

export async function POST(req: NextRequest) {
  const envId = await authenticate(req);
  if (!envId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const data = await req.json();
    const transition = await prisma.workflowTransition.create({ data });
    return NextResponse.json(transition);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
