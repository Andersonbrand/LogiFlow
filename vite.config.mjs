// build: 2026-03-11 12:42
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
    root: ".",
    build: {
        outDir: "dist",
        emptyOutDir: true,
        sourcemap: false,
        chunkSizeWarningLimit: 900,
        rollupOptions: {
            input: "./index.html",
            output: {
                manualChunks(id) {
                    if (!id.includes('node_modules')) return;
                    // Bibliotecas pesadas ficam em arquivos próprios e só são baixadas
                    // quando a tela que as usa é aberta.
                    if (id.includes('@supabase')) return 'supabase';
                    if (id.includes('xlsx')) return 'xlsx';
                    if (id.includes('jszip')) return 'jszip';
                    if (id.includes('recharts') || id.includes('/d3') || id.includes('victory')) return 'charts';
                    if (id.includes('framer-motion')) return 'motion';
                    if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return 'react';
                },
            },
        },
    },
    plugins: [tsconfigPaths(), react()],
    server: {
        port: 4028,
        host: "0.0.0.0",
        strictPort: true,
    },
});
