// Ticket 13, passaggio A (23/12/2026): le nostre Analytics › Sales e Traffic in IT e EN a 1920/1440/1280/820/390, nella
// modalità dei dati in cui si trova il pannello (chi chiama passa prima alla demo o installa i dati finti), in
// outputs/riferimento-t13/nostro/<lingua>/ (demo) o reale-<lingua>/ («Dati reali»), con gli stessi nomi del riferimento
// (foto-analisi-riferimento.js):
// sales-<w>, traffic-<w>, più sales-intera-1440 e traffic-intera-1440 a pagina intera. Misura lo scorrimento orizzontale,
// gli elementi delle schede oltre il bordo e gli errori della console. Rimette `ishtar:lingua` e la finestra.
// Poi affianca.py (vedi LEGGIMI). Uso: browser_run_code_unsafe con filename.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-t13/nostro';
  const ALTEZZE = { 1920: 1080, 1440: 900, 1280: 800, 820: 1180, 390: 844 };
  const LARG = [1920, 1440, 1280, 820, 390].map(w => [w, ALTEZZE[w]]);
  const vista = page.viewportSize();
  const PREFISSO = (await page.evaluate(() => window.IshtarModuli?.modalita)) === 'reale' ? 'reale-' : '';
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  const errori = [], misure = {};
  const suErrore = e => errori.push('pageerror: ' + e.message);
  const suConsole = m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(m.type() + ': ' + m.text()); };
  page.on('pageerror', suErrore);
  page.on('console', suConsole);
  const apri = async (p, v) => {
    await p.goto('about:blank');
    await p.goto(BASE + '#/analytics/' + v, { waitUntil: 'load' });
    await p.waitForTimeout(2600);
    await p.evaluate(() => document.activeElement?.blur());
  };
  // Una foto alla volta fra tutte le schede, a pagina ferma (testo, ingombri e tratti uguali in due letture a 300 ms): scattate
  // insieme il browser può ripetere i riquadri dell'immagine, scattate presto si vedono numeri e animazioni a metà.
  let fila = Promise.resolve();
  const mosse = [];
  const impronta = () => { const v = document.querySelector('.view'); return v.innerText + [...v.querySelectorAll('.card, .chip, .kpi, .coll, i, path')].map(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return [r.left.toFixed(1), r.top.toFixed(1), r.width.toFixed(1), s.opacity, s.strokeDashoffset].join(); }).join('|'); };
  const scatta = (p, opzioni) => (fila = fila.then(async () => {
    await p.bringToFront();
    let a = null, ferma = false;
    for (let i = 0; i < 20 && !ferma; i++) { const b = await p.evaluate(impronta); ferma = b === a; a = b; if (!ferma) await p.waitForTimeout(300); }
    if (!ferma) mosse.push(opzioni.path);
    await p.screenshot(opzioni);
  }));
  const misura = p => p.evaluate(() => ({
    orizzontale: document.scrollingElement.scrollWidth > innerWidth + 1,
    fuori: [...document.querySelectorAll('.il-an *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('.seg'); }).length,
    schede: document.querySelectorAll('.il-an .card').length,
  }));
  try {
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      // Una scheda per larghezza, insieme.
      await Promise.all(LARG.map(async ([w, h]) => {
        const p = await page.context().newPage();
        p.on('pageerror', suErrore);
        p.on('console', suConsole);
        await p.setViewportSize({ width: w, height: h });
        for (const nome of ['sales', 'traffic']) {
          await apri(p, nome);
          await scatta(p, { path: `${USCITA}/${PREFISSO}${lingua}/${nome}-${w}.png` });
          if (w === 1440) await scatta(p, { path: `${USCITA}/${PREFISSO}${lingua}/${nome}-intera-${w}.png`, fullPage: true });
          misure[`${lingua}-${w}-${nome}`] = await misura(p);
        }
        await p.close();
      }));
    }
  } finally {
    page.off('pageerror', suErrore);
    page.off('console', suConsole);
    await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), linguaPrima);
    if (vista) await page.setViewportSize(vista);
  }
  return { misure, mosse, errori };
}
