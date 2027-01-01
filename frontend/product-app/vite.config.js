import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { federation } from "@module-federation/vite";

export default defineConfig({
  base: "/ecommerce_project_microfrontend/product-app/",

  plugins: [
    react(),
    tailwindcss(),

    federation({
      name: "product_app",
      filename: "remoteEntry.js",

      exposes: {
        "./Products": "./src/Products.jsx",
        "./ProductDetails": "./src/ProductDetails.jsx",
      },

      shared: {
        react: { singleton: true },
        "react-dom": { singleton: true },
        i18next: { singleton: true },
        "react-i18next": { singleton: true },
      },

      dts: false,
    }),
  ],

  server: {
    port: 5001,
    strictPort: true,
  },

  build: {
    target: "chrome89",
  },

  test: {
    environment: "jsdom",
    setupFiles: "./src/tests/setup.js",
    globals: true,
    clearMocks: true,
  },
});
