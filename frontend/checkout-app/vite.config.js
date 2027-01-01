import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { federation } from "@module-federation/vite";

export default defineConfig({
  base: "/ecommerce_project_microfrontend/checkout-app/",

  plugins: [
    react(),
    tailwindcss(),

    federation({
      name: "checkout_app",
      filename: "remoteEntry.js",

      exposes: {
        "./Checkout": "./src/Checkout.jsx",
        "./Orders": "./src/Orders.jsx",
        "./OrderDetails": "./src/OrderDetails.jsx",
        "./PaymentHistory": "./src/PaymentHistory.jsx",
        "./ReturnRequests": "./src/ReturnRequests.jsx",
      },

      shared: {
        react: { singleton: true },
        "react-dom": { singleton: true },
        "react-router-dom": { singleton: true },
        i18next: { singleton: true },
        "react-i18next": { singleton: true },
      },

      dts: false,
    }),
  ],

  server: {
    port: 5004,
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
