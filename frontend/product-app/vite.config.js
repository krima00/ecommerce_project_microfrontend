import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { federation } from '@module-federation/vite'

export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),

        federation({
            name: 'product_app',
            filename: 'remoteEntry.js',

            exposes: {
                './Products': './src/Products.jsx',
            },

            shared: ['react', 'react-dom'],
            dts: false,
        }),
    ],

    server: {
        port: 5001,
        strictPort: true,
    },

    build: {
        target: 'chrome89',
    },
})
