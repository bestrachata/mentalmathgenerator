/**
 * Shared TypeScript interfaces for the Math Question Generator app.
 */

export type OperatorType = "addition" | "subtraction" | "multiplication" | "division";

export interface Question {
  id: string;
  operandA: number;
  operator: OperatorType;
  operandB: number;
}

export type PageArrangement = "mixed" | "separated";

export interface GeneratorSettings {
  /** Which operations to include */
  operations: OperatorType[];
  /** Total number of questions to generate */
  questionCount: number;
  /** Minimum number of digits for operands (1–5) */
  minDigits: number;
  /** Maximum number of digits for operands (1–5) */
  maxDigits: number;
  /** Number of columns per page */
  columnsPerPage: number;
  /** Whether to mix all question types on each page, or give each type its own page */
  pageArrangement: PageArrangement;
}

export interface GeneratedSheet {
  /** All questions in order */
  questions: Question[];
  /** Settings used to produce this sheet */
  settings: GeneratorSettings;
}

export const OPERATOR_SYMBOLS: Record<OperatorType, string> = {
  addition: "+",
  subtraction: "−",
  multiplication: "×",
  division: "÷",
};

export const OPERATOR_LABELS: Record<OperatorType, string> = {
  addition: "Addition",
  subtraction: "Subtraction",
  multiplication: "Multiplication",
  division: "Division",
};

export const DEFAULT_SETTINGS: GeneratorSettings = {
  operations: ["addition", "subtraction"],
  questionCount: 20,
  minDigits: 1,
  maxDigits: 2,
  columnsPerPage: 1,
  pageArrangement: "mixed",
};
