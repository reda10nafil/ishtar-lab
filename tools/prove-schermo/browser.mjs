// Il Chromium nascosto delle prove a schermo. playwright-core arriva con il server MCP già installato: niente da scaricare.
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const PANNELLO = 'http://127.0.0.1:4273/ishtar-lab/';
export function playwright() {
  const npm = join(process.env.APPDATA ?? '', 'npm', 'node_modules');
  const base = [join(npm, '@playwright', 'mcp'), npm].find(p => existsSync(join(p, 'package.json')) || existsSync(join(p, 'playwright-core')));
  if (!base) throw new Error('playwright-core non trovato: serve il server MCP di Playwright installato con npm -g.');
  return createRequire(join(base, 'x.js'))('playwright-core');
}
export const cromo = () => playwright().chromium.launch({ headless: true });
