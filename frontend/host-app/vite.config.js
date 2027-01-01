import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { federation } from "@module-federation/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),

    federation({
      name: "host_app",

      remotes: {
        product_app: {
          name: "product_app",
          entry: "http://localhost:5001/remoteEntry.js",
          type: "module",
        },

        cart_app: {
          name: "cart_app",
          entry: "http://localhost:5002/remoteEntry.js",
          type: "module",
        },

        auth_app: {
          name: "auth_app",
          entry: "http://localhost:5003/remoteEntry.js",
          type: "module",
        },

        checkout_app: {
          name: "checkout_app",
          entry: "http://localhost:5004/remoteEntry.js",
          type: "module",
        },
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
    port: 5000,
    strictPort: true,

    fs: {
      allow: [".."],
    },
  },

  build: {
    target: "chrome89",
  },
});
