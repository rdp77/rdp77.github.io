import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import { langRedirects, langRewrites } from "./lib/i18n/config";

const isDev = process.env.NODE_ENV === "development";
const HCAPTCHA = "https://hcaptcha.com https://*.hcaptcha.com";

// Enforced: these can't break anything the site loads.
const csp = "frame-ancestors 'none'; object-src 'none'; base-uri 'self'";

// Report-only: violations show in the browser console and nothing is blocked. Add any new
// third-party origin here. 'unsafe-inline' stays because nonces would make every page dynamic.
const cspReportOnly = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${HCAPTCHA}${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
  `style-src 'self' 'unsafe-inline' ${HCAPTCHA}`,
  // Avatars and covers come from social CDNs whose hostnames change.
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  // Song previews from the iTunes Search API.
  "media-src 'self' https://*.itunes.apple.com",
  `connect-src 'self' https://api4.ipify.org https://api6.ipify.org https://api.lanyard.rest https://api.web3forms.com ${HCAPTCHA}${isDev ? " ws:" : ""}`,
  `frame-src https://drive.google.com ${HCAPTCHA}`,
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  /* config options here */
  headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: csp },
          { key: "Content-Security-Policy-Report-Only", value: cspReportOnly },
        ],
      },
    ];
  },
  // English pages keep their prefix-free URLs; see lib/i18n/config.ts.
  rewrites: async () => langRewrites,
  redirects: async () => langRedirects,
  // Vercel image optimization quota exceeded (402); serve images as-is.
  images: { unoptimized: true },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    agentUpgrade: "security",
    // The root layout sits under app/[lang], so unmatched URLs need their own document.
    globalNotFound: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options

  org: "wreative",

  project: "personal-web",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // This can increase your server load as well as your hosting bill.
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  tunnelRoute: "/monitoring",

  webpack: {
    // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,

    // Tree-shaking options for reducing bundle size
    treeshake: {
      // Automatically tree-shake Sentry logger statements to reduce bundle size
      removeDebugLogging: true,
    },
  },
});
