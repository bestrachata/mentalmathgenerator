/**
 * Pure question generation logic.
 * Produces math questions within the configured digit range.
 * Division always yields whole-number answers.
 */

import { GeneratorSettings, OperatorType, Question } from "./types";

/** Returns a random integer with exactly `digits` digits (or within a digit range). */
function randomWithDigits(minDigits: number, maxDigits: number): number {
  const digits =
    minDigits === maxDigits
      ? minDigits
      : minDigits + Math.floor(Math.random() * (maxDigits - minDigits + 1));
  const min = Math.pow(10, digits - 1);
  const max = Math.pow(10, digits) - 1;
  return min + Math.floor(Math.random() * (max - min + 1));
}

/**
 * Generates a single question for a given operator.
 * Division: operandA is divisor × quotient so the answer is always a whole number.
 */
function generateQuestion(
  operator: OperatorType,
  minDigits: number,
  maxDigits: number,
  index: number
): Question {
  let operandA: number;
  let operandB: number;

  if (operator === "division") {
    // Pick divisor and quotient, compute dividend so answer is always whole
    const divisor = randomWithDigits(minDigits, maxDigits);
    const quotient = randomWithDigits(minDigits, maxDigits);
    operandA = divisor * quotient;
    operandB = divisor;
  } else if (operator === "subtraction") {
    // Ensure result is non-negative: a ≥ b
    const a = randomWithDigits(minDigits, maxDigits);
    const b = randomWithDigits(minDigits, maxDigits);
    operandA = Math.max(a, b);
    operandB = Math.min(a, b);
  } else {
    operandA = randomWithDigits(minDigits, maxDigits);
    operandB = randomWithDigits(minDigits, maxDigits);
  }

  return {
    id: `q-${index}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    operandA,
    operator,
    operandB,
  };
}

/** Shuffles an array in-place using Fisher-Yates. */
function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates the full question list based on current settings.
 *
 * - Mixed mode: operators are distributed as evenly as possible across all questions,
 *   then shuffled so the order feels random.
 * - Separated mode: questions are grouped by operator type in blocks.
 */
export function generateQuestions(settings: GeneratorSettings): Question[] {
  const { operations, questionCount, minDigits, maxDigits, pageArrangement } = settings;

  if (operations.length === 0) return [];

  if (pageArrangement === "separated") {
    // Distribute questions as evenly as possible across operation types, grouped together
    const perOp = Math.floor(questionCount / operations.length);
    const remainder = questionCount % operations.length;
    const questions: Question[] = [];

    operations.forEach((op, opIdx) => {
      const count = perOp + (opIdx < remainder ? 1 : 0);
      for (let i = 0; i < count; i++) {
        questions.push(generateQuestion(op, minDigits, maxDigits, questions.length));
      }
    });

    return questions;
  } else {
    // Mixed: distribute evenly, then shuffle
    const assignments: OperatorType[] = [];
    const perOp = Math.floor(questionCount / operations.length);
    const remainder = questionCount % operations.length;

    operations.forEach((op, opIdx) => {
      const count = perOp + (opIdx < remainder ? 1 : 0);
      for (let i = 0; i < count; i++) {
        assignments.push(op);
      }
    });

    shuffle(assignments);

    return assignments.map((op, i) =>
      generateQuestion(op, minDigits, maxDigits, i)
    );
  }
}
