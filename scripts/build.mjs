// HEATBRIDGE build: bundles React + TypeScript with esbuild, compiles Tailwind v4,
// and inlines everything into a single self-contained dist/index.html.
import { build } from 'esbuild';
import { compile } from 'tailwindcss';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(path.join(root, 'package.json'));

// 1. Bundle the app
const result = await build({
  entryPoints: [path.join(root, 'src/main.tsx')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  jsx: 'automatic',
  write: false,
  legalComments: 'none',
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
});
let js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

// 2. Tailwind: collect candidate class tokens from sources, then compile
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
}
const candidates = new Set();
for (const f of walk(path.join(root, 'src')).filter((f) => /\.(tsx?|css)$/.test(f))) {
  const src = fs.readFileSync(f, 'utf8');
  for (const tok of src.split(/[\s"'`{}()<>,;]+/)) if (tok && tok.length < 120) candidates.add(tok);
}
const inputCss = fs.readFileSync(path.join(root, 'src/styles.css'), 'utf8');
const compiler = await compile(inputCss, {
  base: root,
  loadStylesheet: async (id, base) => {
    const name = id === 'tailwindcss' ? 'tailwindcss/index.css' : id;
    const file = require.resolve(name, { paths: [base] });
    return { path: file, base: path.dirname(file), content: fs.readFileSync(file, 'utf8') };
  },
});
const css = compiler.build([...candidates]);

// 3. Inline into HTML
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace('<!--CSS-->', () => `<style>${css}</style>`)
  .replace('<!--JS-->', () => `<script>${js}</script>`);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/index.html'), html);
console.log(`Built dist/index.html — ${(html.length / 1024).toFixed(0)} KB (css ${(css.length / 1024).toFixed(0)} KB, js ${(js.length / 1024).toFixed(0)} KB)`);
