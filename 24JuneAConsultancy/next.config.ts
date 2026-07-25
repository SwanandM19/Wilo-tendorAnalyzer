import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // /api/ocr sends scanned files as base64 JSON (raw bytes * ~1.37 + JSON
    // overhead). Default proxy buffer is 10MB, which would silently truncate
    // larger OCR uploads before they reach the route handler.
    proxyClientMaxBodySize: "35mb",
  },
};

export default nextConfig;
