import { cp, rename } from 'node:fs/promises';
import { resolve } from 'node:path';

import { defineConfig } from 'vite';

const outDir = resolve(import.meta.dirname, 'dist-demo');
const widgetDir = resolve(import.meta.dirname, 'src/data_grid/static');

// The demo is a separate build from the widget bundle so that the wheel does
// not have to carry a second copy of sqlite-wasm.
export default defineConfig({
    root: resolve(import.meta.dirname, 'examples'),
    base: '/data-grid/',
    build: {
        outDir,
        emptyOutDir: true,
        assetsInlineLimit: 0,
        rollupOptions: {
            input: {
                index: resolve(import.meta.dirname, 'examples/pyscript.html'),
                demo: resolve(import.meta.dirname, 'js/demo.mjs'),
            },
            output: {
                entryFileNames: '[name].mjs',
                assetFileNames: asset => asset.names.some(name => name.endsWith('.css'))
                    ? 'demo.css'
                    : 'assets/[name]-[hash][extname]',
            },
        },
    },
    worker: { format: 'es' },
    optimizeDeps: { exclude: ['@sqlite.org/sqlite-wasm'] },
    // `ISOLATE=1 vite preview` serves the built widget on a cross-origin
    // isolated page, which is what the plain opfs VFS needs (see e2e/widget.spec.mjs).
    preview: process.env.ISOLATE
        ? {
            headers: {
                'Cross-Origin-Opener-Policy': 'same-origin',
                'Cross-Origin-Embedder-Policy': 'require-corp',
            },
        }
        : {},
    plugins: [{
        name: 'demo-as-index',
        closeBundle: async () => {
            await rename(resolve(outDir, 'pyscript.html'), resolve(outDir, 'index.html'));
            // /data-grid/widget.mjs is a published URL that anywidget's `_esm`
            // can point at, so keep serving it alongside the demo.
            await cp(widgetDir, outDir, { recursive: true });
        },
    }],
});
