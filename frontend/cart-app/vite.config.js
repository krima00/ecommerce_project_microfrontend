import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { federation } from "@module-federation/vite";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: "/ecommerce_project_microfrontend/cart-app/",

  plugins: [
    react(),
    tailwindcss(),

    federation({
      name: "cart_app",
      filename: "remoteEntry.js",

      exposes: {
        "./Cart": "./src/Cart.jsx",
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

  resolve: {
    alias: {
      react: path.resolve(__dirname, "node_modules/react"),
      "react-dom": path.resolve(__dirname, "node_modules/react-dom"),
    },
  },

  server: {
    port: 5002,
    strictPort: true,

    fs: {
      allow: [".."],
    },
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
