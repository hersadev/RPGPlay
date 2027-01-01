// Utilidades comunes de las pruebas: un servidor estático del proyecto y un navegador sin ventana.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CAPTURAS = path.join(RAIZ, 'tests', 'capturas');

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

/** Sirve la carpeta del juego en un puerto libre. Devuelve { url, cerrar }. */
export function servidor() {
  const srv = http.createServer((req, res) => {
    const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const fichero = path.join(RAIZ, ruta === '/' ? 'index.html' : ruta);
    if (!fichero.startsWith(RAIZ) || !fs.existsSync(fichero) || fs.statSync(fichero).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(fichero)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(fichero).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}`, cerrar: () => srv.close() })));
}

/** Busca un Chromium de Playwright: el de esta versión o, si no está, el más reciente de la caché. */
function buscarChromium() {
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || (process.platform === 'darwin' ? path.join(os.homedir(), 'Library/Caches/ms-playwright') : path.join(os.homedir(), '.cache/ms-playwright'));
  if (!fs.existsSync(cache)) return null;
  const dirs = fs.readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort((a, b) => parseInt(b.split('-')[1]) - parseInt(a.split('-')[1]));
  for (const d of dirs) {
    for (const sub of fs.readdirSync(path.join(cache, d))) {
      for (const bin of ['chrome-headless-shell', 'chrome-headless-shell.exe', 'headless_shell']) {
        const p = path.join(cache, d, sub, bin);
        if (fs.existsSync(p)) return p;
      }
    }
  }
  return null;
}

export async function navegador() {
  let chromium;
  try { ({ chromium } = await import('playwright-core')); } catch {
    console.error('Falta playwright-core. Ejecuta: npm install && npm run navegador');
    process.exit(2);
  }
  try { return await chromium.launch(); } catch { /* sin el navegador de esta versión */ }
  const exe = process.env.CHROMIUM || buscarChromium();
  if (!exe) { console.error('No encuentro Chromium. Ejecuta: npm run navegador'); process.exit(2); }
  return chromium.launch({ executablePath: exe });
}

/** Abre el juego y recoge los errores de la consola. */
export async function abrirJuego(browser, url) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errores = [];
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  page.on('pageerror', (e) => errores.push(e.message + '\n' + (e.stack || '')));
  await page.goto(url + '/index.html');
  await page.waitForFunction(() => window.__game, null, { timeout: 15000 });
  await page.waitForTimeout(400);
  return { page, errores };
}

let fallos = 0;
export function comprobar(ok, texto) {
  console.log(`${ok ? '  ✓' : '  ✗'} ${texto}`);
  if (!ok) fallos++;
  return ok;
}
export function resumen() {
  console.log(fallos ? `\n${fallos} comprobaciones fallidas` : '\nTodo correcto');
  return fallos;
}
