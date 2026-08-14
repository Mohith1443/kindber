import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

export async function POST() {
  try {
    const org = await prisma.organization.create({ data: { name: "Demo Org" } });
    const proj = await prisma.project.create({ data: { name: "Demo Project", organizationId: org.id } });
    const env = await prisma.environment.create({ data: { name: "Production", projectId: proj.id } });
    const entityType = await prisma.entityType.create({ data: { name: "Order", environmentId: env.id } });

    // Generate a real API key for the UI console to use
    const rawKey = `sk_test_${crypto.randomBytes(16).toString("hex")}`;
    const hashedKey = crypto.createHash("sha256").update(rawKey).digest("hex");

    await prisma.apiKey.create({
      data: {
        name: "Demo Key",
        environmentId: env.id,
        hashedKey
      }
    });

    return NextResponse.json({ environment: env, entityType, apiKey: rawKey });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
