import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { federation } from "@module-federation/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),

    federation({
      name: "cart_app",
      filename: "remoteEntry.js",

      exposes: {
        "./Cart": "./src/Cart.jsx",
      },

      shared: ["react", "react-dom"],
      dts: false,
    }),
  ],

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
});
