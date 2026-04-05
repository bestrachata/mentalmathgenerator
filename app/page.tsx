"use client";

/**
 * Root page — orchestrates settings state, question generation,
 * and renders the two-column (settings + preview) no-scroll layout.
 *
 * Responsive:
 *  - lg+ (desktop/Mac): side-by-side, settings fixed left, preview fills right
 *  - md (iPad): same two-column but more compact
 *  - sm (phone): bottom sheet drawer for settings, preview fills top
 */

import React, { useState, useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import { DEFAULT_SETTINGS, GeneratorSettings, GeneratedSheet } from "@/lib/types";
import { generateQuestions } from "@/lib/questionGenerator";

// Lazy-load panels to avoid SSR issues with @react-pdf/renderer
const SettingsPanel = dynamic(() => import("@/components/SettingsPanel"), {
  ssr: false,
});
const PreviewPanel = dynamic(() => import("@/components/PreviewPanel"), {
  ssr: false,
});

export default function Home() {
  const [settings, setSettings] = useState<GeneratorSettings>(DEFAULT_SETTINGS);
  const [sheet, setSheet] = useState<GeneratedSheet | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleGenerate = useCallback(() => {
    const questions = generateQuestions(settings);
    setSheet({ questions, settings: { ...settings } });
    // Close drawer on mobile after generating
    setDrawerOpen(false);
  }, [settings]);

  // Auto-generate on first mount so the preview isn't empty
  useEffect(() => {
    handleGenerate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex h-dvh overflow-hidden">
      {/*
       * ─────────────────────────────────────────────────────────────
       * DESKTOP / TABLET (md+): side-by-side two-column layout
       * ─────────────────────────────────────────────────────────────
       */}
      <aside
        className="hidden md:flex flex-col flex-shrink-0 w-[340px] lg:w-[380px] h-dvh border-r border-gray-200 bg-white shadow-sm"
      >
        <SettingsPanel
          settings={settings}
          onChange={setSettings}
          onGenerate={handleGenerate}
        />
      </aside>

      <main className="hidden md:flex flex-col flex-1 h-dvh overflow-hidden">
        <PreviewPanel sheet={sheet} onRegenerate={handleGenerate} />
      </main>

      {/*
       * ─────────────────────────────────────────────────────────────
       * MOBILE (< md): preview fills screen, settings in bottom drawer
       * ─────────────────────────────────────────────────────────────
       */}
      <div className="flex md:hidden flex-col h-dvh w-full overflow-hidden">
        {/* Mobile: preview fills the top area */}
        <div className="flex-1 overflow-hidden min-h-0">
          <PreviewPanel sheet={sheet} onRegenerate={handleGenerate} />
        </div>

        {/* Mobile: bottom action bar */}
        <div className="flex-shrink-0 bg-white border-t border-gray-200 px-4 py-3 safe-bottom">
          <button
            onClick={() => setDrawerOpen(true)}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-colors"
          >
            Settings &amp; Generate
          </button>
        </div>

        {/* Mobile: bottom drawer overlay */}
        {drawerOpen && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/40 z-40"
              onClick={() => setDrawerOpen(false)}
            />
            {/* Drawer */}
            <div className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-2xl shadow-2xl max-h-[85dvh] flex flex-col">
              {/* Drag handle */}
              <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
                <div className="w-10 h-1 bg-gray-300 rounded-full" />
              </div>
              <div className="flex-1 overflow-hidden">
                <SettingsPanel
                  settings={settings}
                  onChange={setSettings}
                  onGenerate={handleGenerate}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
