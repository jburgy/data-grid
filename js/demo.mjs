import './dataGrid.mjs';
import pythonSource from './demo.py?url';

const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v314.0.3/full/';
const DATA_URL = 'https://data.cityofnewyork.us/resource/uvbq-3m68.json';

async function fetchText(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`);
    }
    return response.text();
}

async function start(demo) {
    const status = demo.querySelector('[role="status"]');
    const grid = demo.querySelector('data-grid');
    try {
        status.textContent = 'Loading Python and fetching data\u2026';
        const runtime = import(/* @vite-ignore */ `${PYODIDE_URL}pyodide.mjs`)
            .then(({ loadPyodide }) => loadPyodide({ indexURL: PYODIDE_URL }));
        const [pyodide, source, data] = await Promise.all([
            runtime, fetchText(pythonSource), fetchText(DATA_URL), grid.initialize(),
        ]);
        await pyodide.runPythonAsync(source);
        const melt = pyodide.globals.get('melt_json');
        let result;
        let fields;
        let rows;
        try {
            result = melt(data);
            [fields, rows] = result.toJs({ dict_converter: Object.fromEntries });
        } finally {
            result?.destroy();
            melt.destroy();
        }
        status.textContent = `Loading ${rows.length.toLocaleString()} rows into sqlite\u2026`;
        await grid.createTable(fields);
        await grid.bulkInsert(Object.keys(fields), rows);
        grid.querySelector('[data-name="county"]').setAttribute('slot', 'row-axis');
        grid.querySelector('[data-name="amount_type"]').setAttribute('slot', 'col-axis');
        await grid.refresh();
        status.textContent = `${rows.length.toLocaleString()} rows. Drag the attribute chips between the row and column axes.`;
    } catch (error) {
        status.textContent = `Unable to load the demo: ${error.message}`;
        console.error(error);
    }
}

const demo = document.querySelector('.data-grid-demo');
if (demo) {
    await start(demo);
}
