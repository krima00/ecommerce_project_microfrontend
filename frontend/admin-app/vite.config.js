import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { federation } from "@module-federation/vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),

    federation({
      name: "admin_app",

      remotes: {
        auth_app: {
          name: "auth_app",
          entry: "http://localhost:5003/remoteEntry.js",
          type: "module",
        },
      },

      shared: ["react", "react-dom", "react-router-dom"],
      dts: false,
    }),
  ],

  server: {
    port: 5005,
    strictPort: true,

    fs: {
      allow: [".."],
    },
  },

  build: {
    target: "chrome89",
  },
});
