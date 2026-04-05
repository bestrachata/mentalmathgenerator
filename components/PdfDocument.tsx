/**
 * PdfDocument — @react-pdf/renderer A4 document definition.
 *
 * Supports mixed/separated page arrangements and 1–4 columns per page.
 * Questions are formatted horizontally: "43 + 27 = ________"
 * Each question has an answer line underneath for pen/pencil input.
 */

import React from "react";
import {
  Document,
  Page,
  View,
  Text,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";
import {
  GeneratorSettings,
  GeneratedSheet,
  OperatorType,
  OPERATOR_LABELS,
  OPERATOR_SYMBOLS,
  Question,
} from "@/lib/types";

// A4 dimensions in points (pt)
const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN = 36;
const HEADER_HEIGHT = 60;
const QUESTIONS_PER_COLUMN = 13; // comfortably fits on one A4 column

const styles = StyleSheet.create({
  page: {
    width: A4_WIDTH,
    height: A4_HEIGHT,
    paddingHorizontal: MARGIN,
    paddingTop: MARGIN,
    paddingBottom: MARGIN,
    fontFamily: "Helvetica",
    backgroundColor: "#ffffff",
  },
  header: {
    height: HEADER_HEIGHT,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderBottom: "1.5pt solid #1a1a1a",
    paddingBottom: 6,
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    color: "#1a1a1a",
  },
  headerSub: {
    fontSize: 9,
    color: "#666666",
    marginTop: 2,
  },
  headerRight: {
    fontSize: 9,
    color: "#888888",
    textAlign: "right",
  },
  columnsRow: {
    flex: 1,
    flexDirection: "row",
    gap: 0,
  },
  column: {
    flex: 1,
    flexDirection: "column",
    paddingHorizontal: 4,
  },
  columnDivider: {
    width: 1,
    backgroundColor: "#e5e5e5",
    marginHorizontal: 4,
  },
  questionBlock: {
    marginBottom: 14,
  },
  questionText: {
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    color: "#1a1a1a",
    letterSpacing: 0.5,
  },
  answerLine: {
    borderBottom: "1pt solid #999999",
    marginTop: 8,
    marginLeft: 4,
    height: 16,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#4f46e5",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
});

/** Format a question as a string: "43 + 27 =" */
function formatQuestion(q: Question): string {
  const symbol = OPERATOR_SYMBOLS[q.operator];
  return `${q.operandA}  ${symbol}  ${q.operandB}  =`;
}

/** Split an array into chunks of size n */
function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

interface QuestionBlockProps {
  question: Question;
  index: number;
}

function QuestionBlock({ question, index }: QuestionBlockProps) {
  return (
    <View style={styles.questionBlock} wrap={false}>
      <Text style={styles.questionText}>
        {index + 1}. {formatQuestion(question)}
      </Text>
      <View style={styles.answerLine} />
    </View>
  );
}

interface SheetPageProps {
  questions: Question[];
  columnsPerPage: number;
  pageNum: number;
  totalPages: number;
  date: string;
  sectionLabel?: string;
}

/** A single A4 sheet page */
function SheetPage({
  questions,
  columnsPerPage,
  pageNum,
  totalPages,
  date,
  sectionLabel,
  startIndex,
}: SheetPageProps & { startIndex: number }) {
  const qPerCol = QUESTIONS_PER_COLUMN;

  // Distribute questions across columns
  const columns: Question[][] = [];
  for (let c = 0; c < columnsPerPage; c++) {
    const colQuestions = questions.slice(c * qPerCol, (c + 1) * qPerCol);
    if (colQuestions.length > 0) {
      columns.push(colQuestions);
    }
  }

  return (
    <Page size="A4" style={styles.page}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>
            {sectionLabel ? `${sectionLabel} Practice` : "Math Drill Practice"}
          </Text>
          <Text style={styles.headerSub}>Name: ________________________   Time: _______</Text>
        </View>
        <View>
          <Text style={styles.headerRight}>{date}</Text>
          <Text style={styles.headerRight}>
            Page {pageNum} of {totalPages}
          </Text>
        </View>
      </View>

      {/* Columns */}
      <View style={styles.columnsRow}>
        {columns.map((colQuestions, colIdx) => (
          <React.Fragment key={colIdx}>
            {colIdx > 0 && <View style={styles.columnDivider} />}
            <View style={styles.column}>
              {colQuestions.map((q, qIdx) => (
                <QuestionBlock
                  key={q.id}
                  question={q}
                  index={startIndex + colIdx * qPerCol + qIdx}
                />
              ))}
            </View>
          </React.Fragment>
        ))}
      </View>
    </Page>
  );
}

interface PdfDocumentProps {
  sheet: GeneratedSheet;
}

/**
 * Builds the full react-pdf Document with all pages.
 * Handles mixed (all on one page set) and separated (op per page) modes.
 */
export default function PdfDocument({ sheet }: PdfDocumentProps) {
  const { questions, settings } = sheet;
  const { columnsPerPage, pageArrangement, operations } = settings;
  const date = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const qPerPage = columnsPerPage * QUESTIONS_PER_COLUMN;

  // Build list of page descriptors
  interface PageDescriptor {
    questions: Question[];
    sectionLabel?: string;
    startIndex: number;
  }

  const pages: PageDescriptor[] = [];

  if (pageArrangement === "separated") {
    // Group questions by operation type
    const groups: Partial<Record<OperatorType, Question[]>> = {};
    for (const op of operations) {
      groups[op] = questions.filter((q) => q.operator === op);
    }

    let absoluteIndex = 0;
    for (const op of operations) {
      const opQuestions = groups[op] ?? [];
      if (opQuestions.length === 0) continue;

      const pageChunks = chunkArray(opQuestions, qPerPage);
      for (const chunk of pageChunks) {
        pages.push({
          questions: chunk,
          sectionLabel: OPERATOR_LABELS[op],
          startIndex: absoluteIndex,
        });
        absoluteIndex += chunk.length;
      }
    }
  } else {
    // Mixed: just chunk straight through
    const pageChunks = chunkArray(questions, qPerPage);
    let absoluteIndex = 0;
    for (const chunk of pageChunks) {
      pages.push({ questions: chunk, startIndex: absoluteIndex });
      absoluteIndex += chunk.length;
    }
  }

  const totalPages = pages.length;

  return (
    <Document
      title="Math Drill Practice"
      author="Math Drill Generator"
      subject="Mental Arithmetic Practice Sheet"
    >
      {pages.map((pd, pageIdx) => (
        <SheetPage
          key={pageIdx}
          questions={pd.questions}
          columnsPerPage={columnsPerPage}
          pageNum={pageIdx + 1}
          totalPages={totalPages}
          date={date}
          sectionLabel={pd.sectionLabel}
          startIndex={pd.startIndex}
        />
      ))}
    </Document>
  );
}
