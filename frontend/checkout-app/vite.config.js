import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { federation } from "@module-federation/vite";

export default defineConfig({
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
      },

      shared: ["react", "react-dom", "react-router-dom"],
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
});
