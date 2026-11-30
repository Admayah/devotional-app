import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      devOptions: { enabled: true },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        navigateFallback: "/index.html",
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\//,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "google-fonts-stylesheets" },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\//,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-webfonts",
              expiration: { maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
      manifest: {
        name: "Daily Word",
        short_name: "Daily Word",
        description: "A daily Christian devotional app",
        theme_color: "#C1603A",
        background_color: "#FAF5EC",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icons/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        screenshots: [
          {
            src: "/screenshots/today.png",
            sizes: "360x740",
            type: "image/png",
            form_factor: "narrow",
            label: "Today's devotional",
          },
        ],
        handle_links: "preferred",
        categories: ["lifestyle", "books", "education"],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      "/v1": "http://localhost:3000",
      // /s/:shareId — only 8-char base64url share IDs (not /src/...)
      "^/s/[A-Za-z0-9_-]{8}": "http://localhost:3000",
    },
  },
  define: {
    __APP_NAME__: JSON.stringify(process.env["VITE_APP_NAME"] ?? "Daily Word"),
    __API_URL__: JSON.stringify(process.env["VITE_API_URL"] ?? ""),
  },
});
