import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distHtmlPath = path.resolve(rootDir, 'dist', 'index.html');

async function prerender() {
  if (!fs.existsSync(distHtmlPath)) {
    throw new Error(`Missing built HTML at ${distHtmlPath}`);
  }

  const template = fs.readFileSync(distHtmlPath, 'utf8');
  if (!template.includes('<div id="root"></div>')) {
    throw new Error('Could not find <div id="root"></div> mount point in dist/index.html');
  }

  const vite = await createServer({
    root: rootDir,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
  });

  try {
    const mod = await vite.ssrLoadModule('/src/entry-server.tsx');
    const rawHtml = mod.render();
    // Keep resource hints in <head>; strip any React 19 floated preload link inside #root so hydration matches 1:1
    const cleanRootHtml = rawHtml.replace(/^(?:<link[^>]*\/>\s*)+/i, '');
    const heroPreloadTag =
      '    <link rel="preload" as="image" type="image/webp" href="/src/assets/images/hero_raindrop_sphere_1796486262218.webp" fetchpriority="high" />\n';
    let finalHtml = template.replace('<div id="root"></div>', `<div id="root">${cleanRootHtml}</div>`);
    if (!template.includes('hero_raindrop_sphere_1796486262218.webp')) {
      finalHtml = finalHtml.replace('  </head>', `${heroPreloadTag}  </head>`);
    }
    fs.writeFileSync(distHtmlPath, finalHtml, 'utf8');
    console.log(`[prerender] Injected ${cleanRootHtml.length} chars into dist/index.html`);
  } finally {
    await vite.close();
  }
}

prerender().catch((err) => {
  console.error('[prerender] Failed:', err);
  process.exit(1);
});
