import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { federation } from '@module-federation/vite'

export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),

        federation({
            name: 'auth_app',
            filename: 'remoteEntry.js',

            exposes: {
                './Login': './src/Login.jsx',
                './Register': './src/Register.jsx',
            },

            shared: ['react', 'react-dom', 'react-router-dom'],
            dts: false,
        }),
    ],

    server: {
        port: 5003,
        strictPort: true,
    },

    build: {
        target: 'chrome89',
    },
})
