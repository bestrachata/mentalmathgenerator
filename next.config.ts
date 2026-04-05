import type { NextConfig } from "next";

/**
 * @react-pdf/renderer uses native canvas bindings that are incompatible with
 * Vercel's serverless runtime. Since all PDF generation is client-side
 * (dynamic imports with ssr: false), we exclude it from server bundles entirely.
 */
const nextConfig: NextConfig = {
  serverExternalPackages: ["@react-pdf/renderer", "canvas"],
};

export default nextConfig;
