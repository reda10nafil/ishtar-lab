// Ticket 12, passaggio B (22/12/2026): Invoices in IT e EN a 1920/1440/1280/820/390, in «Dati demo», in
// outputs/riferimento-t12/nostro/<lingua>/ con gli stessi nomi del riferimento (foto-fatture-riferimento.js):
// invoices-<w> (elenco), invoices-scheda-<w> (scheda della fattura scaduta più recente, come «5 days late» nel
// riferimento; chiusa con Esc) e invoices-nuova-<w> («Nuova fattura» dalla testata, chiusa con Esc: nulla si salva).
// Misura lo scorrimento orizzontale della pagina e della tabella, gli elementi oltre il bordo, il fuoco dopo Esc.
// Rimette `ishtar:lingua`, il filtro delle fatture e la finestra; la modalità dei dati la lascia com'era (chi chiama
// passa prima alla demo). Poi affianca.py --pagine invoices,invoices-scheda,invoices-nuova (vedi LEGGIMI).
// Uso: browser_run_code_unsafe con filename.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-t12/nostro';
  const LARG = [[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]];
  const vista = page.viewportSize();
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  const errori = [], misure = {};
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(m.type() + ': ' + m.text()); });
  const apri = async () => {
    await page.goto('about:blank');
    await page.goto(BASE + '#/invoices', { waitUntil: 'load' });
    await page.waitForTimeout(2300);
    await page.evaluate(() => document.activeElement?.blur());
  };
  const misura = () => page.evaluate(() => {
    const wrap = document.querySelector('.il-fat__registro .table-wrap');
    return {
      orizzontale: document.scrollingElement.scrollWidth > innerWidth + 1,
      tabella: wrap ? wrap.scrollWidth - wrap.clientWidth : null,
      fuori: [...document.querySelectorAll('.il-fat *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && !e.closest('.il-fat__filtri') && (r.right > innerWidth + 1 || r.left < -1); }).length,
      azione: getComputedStyle(document.querySelector('.il-fat__c-azione') || document.body).display,
    };
  });
  const fuoco = () => page.evaluate(() => { const a = document.activeElement; return a?.dataset?.id ?? a?.dataset?.ilAzione ?? a?.className ?? null; });
  try {
    await page.goto(BASE + '#/invoices', { waitUntil: 'load' });
    await page.evaluate(() => sessionStorage.removeItem('ishtar:fatture-filtro'));
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      for (const [w, h] of LARG) {
        await page.setViewportSize({ width: w, height: h });
        await apri();
        await page.screenshot({ path: `${USCITA}/${lingua}/invoices-${w}.png` });
        misure[`${lingua}-${w}-elenco`] = await misura();
        // Scheda: la scaduta più recente (in cima fra le scadute).
        await page.locator('.il-fat__riga--scaduta').first().locator('.il-fat__c-riv').click();
        await page.waitForTimeout(900);
        await page.evaluate(() => document.activeElement?.blur());
        await page.screenshot({ path: `${USCITA}/${lingua}/invoices-scheda-${w}.png` });
        const piede = await page.evaluate(() => { const f = document.querySelector('.drawer .drawer__foot'); return f ? new Set([...f.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().top))).size : 0; });
        await page.keyboard.press('Escape');
        await page.waitForTimeout(600);
        misure[`${lingua}-${w}-scheda`] = { righePiede: piede, fuocoDopoEsc: await fuoco(), indirizzo: await page.evaluate(() => location.hash) };
        // Nuova fattura dalla testata.
        await page.click('[data-il-azione="nuova-fattura"]');
        await page.waitForTimeout(600);
        await page.screenshot({ path: `${USCITA}/${lingua}/invoices-nuova-${w}.png` });
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
        misure[`${lingua}-${w}-nuova`] = { fuocoDopoEsc: await fuoco() };
      }
    }
  } finally {
    await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), linguaPrima);
    await page.evaluate(() => sessionStorage.removeItem('ishtar:fatture-filtro'));
    if (vista) await page.setViewportSize(vista);
  }
  return { misure, errori };
}
