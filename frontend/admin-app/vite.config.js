import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { federation } from "@module-federation/vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const isProduction = mode === "production";

  return {
    base: isProduction ? "/ecommerce_project_microfrontend/admin-app/" : "/",

    plugins: [
      react(),
      tailwindcss(),

      federation({
        name: "admin_app",

        remotes: {
          auth_app: {
            name: "auth_app",
            entry: isProduction
              ? "https://krima00.github.io/ecommerce_project_microfrontend/auth-app/remoteEntry.js"
              : "http://localhost:5003/remoteEntry.js",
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
  };
});
