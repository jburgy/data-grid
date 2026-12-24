import { defineConfig, devices } from '@playwright/test';

const PORT = 5174; // not 5173, so a dev server you already have open is left alone
const DEMO_PORT = 5176;
const ISOLATED_DEMO_PORT = 5177;
const baseURL = `http://localhost:${PORT}/data-grid/`;
const demoURL = `http://localhost:${DEMO_PORT}/data-grid/`;
const isolatedDemoURL = `http://localhost:${ISOLATED_DEMO_PORT}/data-grid/`;

export default defineConfig({
    testDir: 'e2e',
    // The suite shares one OPFS database, so keep it sequential.
    workers: 1,
    fullyParallel: false,
    forbidOnly: Boolean(process.env.CI),
    reporter: 'list',
    use: { trace: 'retain-on-failure' },
    projects: [
        {
            name: 'chromium',
            testIgnore: ['pyscript.spec.mjs', 'widget.spec.mjs'],
            use: { ...devices['Desktop Chrome'], baseURL },
        },
        {
            // Served by `vite preview`, which sends no COOP/COEP -- the demo is
            // built to work without them, as GitHub Pages does.
            name: 'demo',
            testMatch: 'pyscript.spec.mjs',
            use: { ...devices['Desktop Chrome'], baseURL: demoURL },
        },
        {
            // The built widget on an isolated page, so the plain opfs VFS can run.
            name: 'widget',
            testMatch: 'widget.spec.mjs',
            use: { ...devices['Desktop Chrome'], baseURL: isolatedDemoURL },
        },
    ],
    webServer: [
        {
            // sqlite-wasm reaches OPFS through SharedArrayBuffer, so the page has to
            // be cross-origin isolated; vite.config.mjs already sends COOP/COEP.
            command: `npx vite --port ${PORT} --strictPort`,
            url: `${baseURL}e2e/fixture.html`,
            reuseExistingServer: !process.env.CI,
            stdout: 'pipe',
        },
        {
            command: `npx vite preview --config vite.demo.config.mjs --port ${DEMO_PORT} --strictPort`,
            url: demoURL,
            reuseExistingServer: !process.env.CI,
            stdout: 'pipe',
        },
        {
            // Vite >= 8.4 refuses a second preview of the same project unless
            // told otherwise; this one differs only in port and headers.
            command: `npx vite preview --config vite.demo.config.mjs --port ${ISOLATED_DEMO_PORT} --strictPort --bypass-lock`,
            env: { ISOLATE: '1' },
            url: isolatedDemoURL,
            reuseExistingServer: !process.env.CI,
            stdout: 'pipe',
        },
    ],
});
