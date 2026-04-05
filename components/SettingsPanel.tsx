"use client";

/**
 * SettingsPanel — all user-configurable options for the math drill sheet.
 * Designed to be compact enough to fit without scrolling alongside the preview.
 */

import React from "react";
import {
  GeneratorSettings,
  OperatorType,
  OPERATOR_LABELS,
  OPERATOR_SYMBOLS,
} from "@/lib/types";

interface SettingsPanelProps {
  settings: GeneratorSettings;
  onChange: (settings: GeneratorSettings) => void;
  onGenerate: () => void;
}

const OPERATORS: OperatorType[] = [
  "addition",
  "subtraction",
  "multiplication",
  "division",
];

export default function SettingsPanel({
  settings,
  onChange,
  onGenerate,
}: SettingsPanelProps) {
  function update(partial: Partial<GeneratorSettings>) {
    onChange({ ...settings, ...partial });
  }

  function toggleOperation(op: OperatorType) {
    const current = settings.operations;
    if (current.includes(op)) {
      // Don't allow deselecting the last one
      if (current.length === 1) return;
      update({ operations: current.filter((o) => o !== op) });
    } else {
      update({ operations: [...current, op] });
    }
  }

  function clamp(val: number, min: number, max: number) {
    return Math.min(max, Math.max(min, val));
  }

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-gray-100">
        <h1 className="text-lg font-bold text-gray-900 tracking-tight">
          Math Drill Generator
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">Configure your practice sheet</p>
      </div>

      {/* Scrollable content area — only if content overflows on very small screens */}
      <div className="settings-scroll flex-1 overflow-y-auto px-5 py-4 space-y-5">

        {/* Operations */}
        <section>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Operations
          </label>
          <div className="grid grid-cols-2 gap-2">
            {OPERATORS.map((op) => {
              const active = settings.operations.includes(op);
              return (
                <button
                  key={op}
                  onClick={() => toggleOperation(op)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border-2 text-sm font-semibold transition-all ${
                    active
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                      : "border-gray-200 bg-white text-gray-400 hover:border-gray-300"
                  }`}
                >
                  <span className="text-base w-5 text-center">
                    {OPERATOR_SYMBOLS[op]}
                  </span>
                  <span className="text-xs">{OPERATOR_LABELS[op]}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Number of Questions */}
        <section>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Number of Questions
          </label>
          <div className="flex items-center gap-3">
            <button
              onClick={() => update({ questionCount: clamp(settings.questionCount - 5, 5, 200) })}
              className="w-9 h-9 rounded-lg border border-gray-200 text-gray-600 font-bold text-lg hover:bg-gray-50 active:bg-gray-100 transition-colors flex items-center justify-center"
            >
              −
            </button>
            <input
              type="number"
              min={5}
              max={200}
              value={settings.questionCount}
              onChange={(e) =>
                update({ questionCount: clamp(parseInt(e.target.value) || 5, 5, 200) })
              }
              className="flex-1 text-center text-lg font-bold text-gray-900 border border-gray-200 rounded-lg py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <button
              onClick={() => update({ questionCount: clamp(settings.questionCount + 5, 5, 200) })}
              className="w-9 h-9 rounded-lg border border-gray-200 text-gray-600 font-bold text-lg hover:bg-gray-50 active:bg-gray-100 transition-colors flex items-center justify-center"
            >
              +
            </button>
          </div>
        </section>

        {/* Digit Range */}
        <section>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Digit Range
          </label>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Min digits</span>
                <span className="font-bold text-gray-800">{settings.minDigits}</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={settings.minDigits}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  update({
                    minDigits: val,
                    maxDigits: Math.max(settings.maxDigits, val),
                  });
                }}
                className="w-full accent-indigo-500"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Max digits</span>
                <span className="font-bold text-gray-800">{settings.maxDigits}</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={settings.maxDigits}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  update({
                    maxDigits: val,
                    minDigits: Math.min(settings.minDigits, val),
                  });
                }}
                className="w-full accent-indigo-500"
              />
            </div>
            <p className="text-xs text-gray-400">
              Numbers will have between {settings.minDigits} and {settings.maxDigits} digit
              {settings.maxDigits > 1 ? "s" : ""}
            </p>
          </div>
        </section>

        {/* Columns Per Page */}
        <section>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Columns Per Page
          </label>
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((col) => (
              <button
                key={col}
                onClick={() => update({ columnsPerPage: col })}
                className={`flex-1 py-2 rounded-lg border-2 text-sm font-bold transition-all ${
                  settings.columnsPerPage === col
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                    : "border-gray-200 text-gray-400 hover:border-gray-300"
                }`}
              >
                {col}
              </button>
            ))}
          </div>
        </section>

        {/* Page Arrangement */}
        <section>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Page Arrangement
          </label>
          <div className="flex gap-2">
            {(["mixed", "separated"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => update({ pageArrangement: mode })}
                className={`flex-1 py-2 px-3 rounded-lg border-2 text-xs font-semibold capitalize transition-all ${
                  settings.pageArrangement === mode
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                    : "border-gray-200 text-gray-400 hover:border-gray-300"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-1.5">
            {settings.pageArrangement === "mixed"
              ? "All operation types mixed together on each page"
              : "Each operation type on its own page"}
          </p>
        </section>
      </div>

      {/* Generate Button */}
      <div className="px-5 py-4 border-t border-gray-100">
        <button
          onClick={onGenerate}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold rounded-xl text-sm transition-colors shadow-sm"
        >
          Generate Sheet
        </button>
      </div>
    </div>
  );
}
