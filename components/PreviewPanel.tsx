"use client";

/**
 * PreviewPanel — scaled live HTML preview of the generated sheet, plus Export PDF button.
 *
 * The HTML preview mirrors the PDF layout so users see exactly what they'll get.
 * PDF export uses @react-pdf/renderer dynamically to avoid SSR issues.
 */

import React, { useState, useRef, useEffect, useCallback } from "react";
import { GeneratedSheet, OPERATOR_LABELS, OPERATOR_SYMBOLS } from "@/lib/types";

interface PreviewPanelProps {
  sheet: GeneratedSheet | null;
  onRegenerate: () => void;
}

// A4 dimensions in px at 96dpi equivalent (used for the preview canvas)
const A4_W = 794;
const A4_H = 1123;
const MARGIN = 48;
const HEADER_H = 80;
const Q_PER_COL = 13;

/** Format a single question for display */
function fmtQuestion(
  operandA: number,
  operator: string,
  operandB: number
): string {
  return `${operandA}  ${operator}  ${operandB}  =`;
}

/** Split array into chunks */
function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

interface PreviewPageProps {
  pageQuestions: { question: import("@/lib/types").Question; index: number }[];
  columnsPerPage: number;
  pageNum: number;
  totalPages: number;
  sectionLabel?: string;
}

function PreviewPage({
  pageQuestions,
  columnsPerPage,
  pageNum,
  totalPages,
  sectionLabel,
}: PreviewPageProps) {
  const date = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  // Distribute questions into columns
  const columns: typeof pageQuestions[] = Array.from(
    { length: columnsPerPage },
    (_, c) => pageQuestions.slice(c * Q_PER_COL, (c + 1) * Q_PER_COL)
  ).filter((col) => col.length > 0);

  return (
    <div
      style={{
        width: A4_W,
        height: A4_H,
        backgroundColor: "#ffffff",
        padding: MARGIN,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
        flexShrink: 0,
      }}
    >
      {/* Header */}
      <div
        style={{
          height: HEADER_H,
          borderBottom: "2px solid #1a1a1a",
          paddingBottom: 8,
          marginBottom: 16,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexShrink: 0,
        }}
      >
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#1a1a1a" }}>
            {sectionLabel ? `${sectionLabel} Practice` : "Math Drill Practice"}
          </div>
          <div style={{ fontSize: 11, color: "#666", marginTop: 4 }}>
            Name: ________________________&nbsp;&nbsp;&nbsp;Time: _______
          </div>
        </div>
        <div style={{ textAlign: "right", fontSize: 11, color: "#888" }}>
          <div>{date}</div>
          <div>
            Page {pageNum} of {totalPages}
          </div>
        </div>
      </div>

      {/* Columns */}
      <div style={{ flex: 1, display: "flex", gap: 0 }}>
        {columns.map((colQs, ci) => (
          <React.Fragment key={ci}>
            {ci > 0 && (
              <div
                style={{
                  width: 1,
                  backgroundColor: "#e5e5e5",
                  margin: "0 6px",
                }}
              />
            )}
            <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              {colQs.map(({ question: q, index }) => (
                <div key={q.id} style={{ marginBottom: 18 }}>
                  <div
                    style={{
                      fontSize: 22,
                      fontWeight: 700,
                      color: "#1a1a1a",
                      letterSpacing: 0.5,
                    }}
                  >
                    {index + 1}.&nbsp;{fmtQuestion(q.operandA, OPERATOR_SYMBOLS[q.operator], q.operandB)}
                  </div>
                  <div
                    style={{
                      borderBottom: "1px solid #aaa",
                      marginTop: 10,
                      height: 18,
                      marginLeft: 4,
                    }}
                  />
                </div>
              ))}
            </div>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

export default function PreviewPanel({
  sheet,
  onRegenerate,
}: PreviewPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);

  // Compute scale to fit A4 within container
  const computeScale = useCallback(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const availW = el.clientWidth - 32;
    const availH = el.clientHeight - 80; // leave room for page nav
    const scaleW = availW / A4_W;
    const scaleH = availH / A4_H;
    setScale(Math.min(scaleW, scaleH, 1));
  }, []);

  useEffect(() => {
    computeScale();
    const ro = new ResizeObserver(computeScale);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [computeScale]);

  // Reset to first page when sheet changes
  useEffect(() => {
    setCurrentPage(0);
  }, [sheet]);

  // Build page descriptors for the preview (mirrors PdfDocument logic)
  const pages = React.useMemo(() => {
    if (!sheet) return [];
    const { questions, settings } = sheet;
    const { columnsPerPage, pageArrangement, operations } = settings;
    const qPerPage = columnsPerPage * Q_PER_COL;

    interface PreviewPageDesc {
      questions: typeof questions;
      sectionLabel?: string;
      startIndex: number;
    }

    const result: PreviewPageDesc[] = [];

    if (pageArrangement === "separated") {
      let abs = 0;
      for (const op of operations) {
        const opQs = questions.filter((q) => q.operator === op);
        if (!opQs.length) continue;
        for (const ch of chunk(opQs, qPerPage)) {
          result.push({ questions: ch, sectionLabel: OPERATOR_LABELS[op], startIndex: abs });
          abs += ch.length;
        }
      }
    } else {
      let abs = 0;
      for (const ch of chunk(questions, qPerPage)) {
        result.push({ questions: ch, startIndex: abs });
        abs += ch.length;
      }
    }

    return result;
  }, [sheet]);

  async function handleExportPdf() {
    if (!sheet) return;
    setExporting(true);
    try {
      // Dynamic import to avoid SSR issues
      const [{ pdf }, { default: PdfDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/PdfDocument"),
      ]);
      const blob = await pdf(<PdfDocument sheet={sheet} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `math-drill-${new Date().toISOString().slice(0, 10)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("PDF export failed:", e);
      alert("PDF export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex flex-col h-full bg-gray-50" ref={containerRef}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200 gap-3 flex-shrink-0">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          {sheet ? (
            <>
              <span className="font-semibold text-gray-900">
                {sheet.questions.length} questions
              </span>
              <span>·</span>
              <span>{pages.length} page{pages.length !== 1 ? "s" : ""}</span>
            </>
          ) : (
            <span className="text-gray-400">No sheet generated yet</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onRegenerate}
            className="px-4 py-2 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 active:bg-gray-100 transition-colors"
          >
            Regenerate
          </button>
          <button
            onClick={handleExportPdf}
            disabled={!sheet || exporting}
            className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            {exporting ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Exporting…
              </>
            ) : (
              <>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Export PDF
              </>
            )}
          </button>
        </div>
      </div>

      {/* Preview area */}
      <div className="flex-1 flex flex-col items-center justify-center overflow-hidden p-4">
        {!sheet ? (
        <div className="text-center">
            <div className="w-16 h-20 mx-auto mb-4 rounded border-2 border-gray-200 bg-white flex items-center justify-center">
              <div className="space-y-1.5">
                <div className="w-8 h-1 bg-gray-200 rounded" />
                <div className="w-8 h-1 bg-gray-200 rounded" />
                <div className="w-8 h-1 bg-gray-200 rounded" />
              </div>
            </div>
            <p className="text-gray-500 text-sm font-medium">
              Configure your settings and click{" "}
              <span className="font-bold text-indigo-600">Generate Sheet</span>
            </p>
          </div>
        ) : (
          <>
            {/* Scaled A4 page */}
            <div
              style={{
                width: A4_W * scale,
                height: A4_H * scale,
                flexShrink: 0,
                position: "relative",
              }}
            >
              <div
                style={{
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                  width: A4_W,
                  height: A4_H,
                  boxShadow: "0 4px 24px rgba(0,0,0,0.15)",
                  borderRadius: 2,
                  overflow: "hidden",
                }}
              >
                {pages[currentPage] && (
                  <PreviewPage
                    pageQuestions={pages[currentPage].questions.map((q, i) => ({
                      question: q,
                      index: pages[currentPage].startIndex + i,
                    }))}
                    columnsPerPage={sheet.settings.columnsPerPage}
                    pageNum={currentPage + 1}
                    totalPages={pages.length}
                    sectionLabel={pages[currentPage].sectionLabel}
                  />
                )}
              </div>
            </div>

            {/* Page navigation */}
            {pages.length > 1 && (
              <div className="flex items-center gap-3 mt-4">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                  disabled={currentPage === 0}
                  className="w-8 h-8 rounded-full border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-sm"
                >
                  ‹
                </button>
                <span className="text-sm text-gray-500">
                  <span className="font-semibold text-gray-800">{currentPage + 1}</span>
                  {" / "}{pages.length}
                  {pages[currentPage].sectionLabel && (
                    <span className="ml-2 text-indigo-600 font-medium">
                      {pages[currentPage].sectionLabel}
                    </span>
                  )}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(pages.length - 1, p + 1))}
                  disabled={currentPage === pages.length - 1}
                  className="w-8 h-8 rounded-full border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-sm"
                >
                  ›
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
