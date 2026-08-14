import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function executeTransition({
  entityId,
  targetStateId,
  transitionName,
  expectedVersion,
}: {
  entityId: string;
  targetStateId: string;
  transitionName: string;
  expectedVersion: number;
}) {
  return await prisma.$transaction(async (tx) => {
    // 1. Fetch current entity and snapshot to check version
    const snapshot = await tx.entitySnapshot.findFirst({
      where: { entityId },
      orderBy: { version: 'desc' },
    });

    if (!snapshot) {
      throw new Error(`Entity snapshot not found for ${entityId}`);
    }

    if (snapshot.version !== expectedVersion) {
      throw new Error(`Optimistic locking failure: expected version ${expectedVersion}, but found ${snapshot.version}`);
    }

    // 2. Fetch current state to see if it's terminal
    const currentState = await tx.workflowState.findUnique({
      where: { id: snapshot.stateId },
    });

    if (!currentState) {
      throw new Error(`Current state not found: ${snapshot.stateId}`);
    }

    if (currentState.isTerminal) {
      throw new Error(`Cannot transition from a terminal state: ${currentState.name}`);
    }

    // 3. Validate transition is allowed
    const allowedTransition = await tx.workflowTransition.findFirst({
      where: {
        fromStateId: currentState.id,
        toStateId: targetStateId,
        name: transitionName,
      },
    });

    if (!allowedTransition) {
      throw new Error(`Invalid transition: ${transitionName} from ${currentState.name} to target state is not allowed`);
    }

    // 4. Perform updates
    const newVersion = snapshot.version + 1;

    // Update entity
    const updatedEntity = await tx.entity.update({
      where: { id: entityId },
      data: { stateId: targetStateId },
    });

    // Create new snapshot
    await tx.entitySnapshot.create({
      data: {
        entityId,
        stateId: targetStateId,
        version: newVersion,
      },
    });

    return { entity: updatedEntity, previousState: currentState, newVersion };
  });
}
