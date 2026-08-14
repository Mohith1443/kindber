import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { authenticate } from "../../../../auth";
import { z } from "zod";

const prisma = new PrismaClient();

const WorkflowSchema = z.object({
  name: z.string(),
  states: z.array(z.object({ name: z.string(), isTerminal: z.boolean().optional() })),
  transitions: z.array(z.object({ name: z.string(), fromStateId: z.string(), toStateId: z.string() })).optional(),
});

export async function POST(req: NextRequest) {
  const envId = await authenticate(req);
  if (!envId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const json = await req.json();
    const { name, states, transitions } = WorkflowSchema.parse(json);

    const workflow = await prisma.workflow.create({
      data: {
        name,
        environmentId: envId,
        states: {
          create: states,
        },
      },
      include: {
        states: true,
      }
    });

    if (transitions && transitions.length > 0) {
      await prisma.workflowTransition.createMany({
         data: transitions.map((t: any) => ({
           ...t,
           workflowId: workflow.id
         }))
      });
    }

    return NextResponse.json(workflow, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
