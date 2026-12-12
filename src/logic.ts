import type { Diagnosis, Phase } from "./types";

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const current = next[index];
    next[index] = next[swap];
    next[swap] = current;
  }
  return next;
}

export function startRun(originId: string): Phase {
  return { type: "question", originId, currentId: originId, wrongIds: [] };
}

export function answerQuestion(
  phase: Extract<Phase, { type: "question" }>,
  correct: boolean,
  prerequisiteId: string | null,
): Phase {
  if (correct) {
    if (phase.wrongIds.length === 0) {
      return {
        type: "result",
        result: {
          status: "clear",
          selectedUnitId: phase.originId,
          startUnitId: null,
          pathIds: [],
          foundationOkId: null,
        },
      };
    }
    const pathIds = [...phase.wrongIds].reverse();
    return {
      type: "result",
      result: {
        status: "restudy",
        selectedUnitId: phase.originId,
        startUnitId: pathIds[0],
        pathIds,
        foundationOkId: phase.currentId,
      },
    };
  }

  return {
    type: "feedback",
    originId: phase.originId,
    currentId: phase.currentId,
    wrongIds: [...phase.wrongIds, phase.currentId],
    nextId: prerequisiteId,
  };
}

export function continueAfterFeedback(phase: Extract<Phase, { type: "feedback" }>): Phase {
  if (phase.nextId) {
    return {
      type: "question",
      originId: phase.originId,
      currentId: phase.nextId,
      wrongIds: phase.wrongIds,
    };
  }
  const pathIds = [...phase.wrongIds].reverse();
  return {
    type: "result",
    result: {
      status: "restudy",
      selectedUnitId: phase.originId,
      startUnitId: pathIds[0],
      pathIds,
      foundationOkId: null,
    },
  };
}

export function stepCount(result: Diagnosis): number {
  return result.pathIds.length;
}
