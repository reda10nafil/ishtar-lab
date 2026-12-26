// Piani, ticket 07 (26/12/2026): finestra «Licenza» (UX-08) ed elenco «Come si contano i numeri» in Aiuto (ANA-01), in demo.
// Licenza: si apre dal nome in fondo alla barra laterale; la versione scritta è VERSIONE di versione.mjs; «Avvisi dei
// componenti» e la licenza completa rispondono 200 come testo; «Guida: Aiuto» chiude la finestra e porta ad Aiuto.
// Aiuto: una scheda con i cinque numeri (ricavi, ordini, valore medio, conversione, margine) nella voce a scomparsa delle
// domande; aperta, ogni voce ha sette righe (dove, formula, fonte, valuta, fuso, esclusioni, aggiornamento). Si apre anche
// con la tastiera (Invio sul titolo). In inglese gli stessi cinque, tradotti. Nessun errore in console.
// Lancio: node tools/prove-schermo/esegui.mjs demo tools/prove-schermo/prova-licenza-indicatori.js
async (page) => {
  const BASE = 'http://127.0.0.1:4273', errori = [];
  const suErrore = e => errori.push(String(e).slice(0, 200));
  const suConsole = m => { if (m.type() === 'error') errori.push(m.text().slice(0, 200)); };
  page.on('pageerror', suErrore); page.on('console', suConsole);
  const esito = {};
  let eccezione = null;
  const leggiScheda = () => page.evaluate(() => {
    const s = document.querySelector('.il-aiuto__indicatori');
    if (!s) return null;
    return {
      titolo: s.querySelector('h2')?.innerText.trim(), voci: [...s.querySelectorAll('.faq__item')].map(v => v.querySelector('.faq__q b')?.innerText.trim()),
      aperte: [...s.querySelectorAll('.faq__item.is-open')].map(v => ({ titolo: v.querySelector('.faq__q b')?.innerText.trim(),
        righe: [...v.querySelectorAll('.il-ind')].map(r => r.querySelector('b')?.innerText.trim()), testo: v.querySelector('.faq__a')?.innerText ?? '' })),
      colonna: s.parentElement?.className, primaSorella: s.previousElementSibling?.querySelector('.faq') ? 'domande' : null,
    };
  });
  try {
    esito.versione = await page.evaluate(async () => (await import('/ishtar-lab/versione.mjs')).VERSIONE);
    await page.goto(`${BASE}/ishtar-lab/#/home`);
    await page.waitForFunction(() => window.IshtarModuli?.modalita === 'demo' && document.querySelector('.side__foot .ishtar-license-link') && window.IshtarCatalog?.license);
    await page.locator('.side__foot .ishtar-license-link').click();
    await page.waitForSelector('dialog.il-dialog[open] [data-il-versione]');
    esito.licenza = await page.evaluate(() => {
      const d = document.querySelector('dialog.il-dialog[open]');
      return { titolo: d.querySelector('h2')?.innerText, versione: d.querySelector('[data-il-versione]')?.innerText, avvisi: d.querySelector('[data-il-avvisi]')?.getAttribute('href'),
        guida: d.querySelector('[data-il-guida]')?.getAttribute('href'), licenza: d.querySelector('a[href$="LICENSE-Ishtar.txt"]')?.getAttribute('href'), crediti: Boolean(d.querySelector('[data-il-crediti]')) };
    });
    await page.screenshot({ path: 'outputs/prove-07/licenza.png' });
    for (const k of ['avvisi', 'licenza']) {
      const r = await page.request.get(`${BASE}${esito.licenza[k]}`);
      esito.licenza[`${k}Stato`] = [r.status(), (r.headers()['content-type'] ?? '').split(';')[0], (await r.text()).length > 200];
    }
    await page.locator('dialog.il-dialog[open] [data-il-guida]').click();
    await page.waitForFunction(() => location.hash === '#/help' && document.querySelector('.il-aiuto__indicatori'), null, { timeout: 15000 });
    esito.dopoGuida = await page.evaluate(() => ({ hash: location.hash, aperte: document.querySelectorAll('dialog[open]').length }));
    await page.waitForTimeout(800);
    esito.chiusa = await leggiScheda();
    // Tastiera: fuoco sul titolo della prima voce e Invio.
    await page.locator('.il-aiuto__indicatori .faq__q').first().focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    esito.tastiera = { aperta: await page.locator('.il-aiuto__indicatori .faq__q').first().getAttribute('aria-expanded'), scheda: await leggiScheda() };
    // Tutte le voci, una alla volta (ne resta aperta una sola).
    esito.voci = [];
    const titoli = page.locator('.il-aiuto__indicatori .faq__q');
    for (let i = 0; i < await titoli.count(); i++) {
      if (await titoli.nth(i).getAttribute('aria-expanded') !== 'true') await titoli.nth(i).click();
      await page.waitForTimeout(450);
      esito.voci.push((await leggiScheda()).aperte);
    }
    await page.locator('.il-aiuto__indicatori').scrollIntoViewIfNeeded();
    await page.locator('.il-aiuto__indicatori').screenshot({ path: 'outputs/prove-07/aiuto-indicatori.png' });
    // Inglese.
    await page.evaluate(() => localStorage.setItem('ishtar:lingua', 'en'));
    await page.reload();
    await page.waitForFunction(() => document.querySelector('.il-aiuto__indicatori .faq__item'), null, { timeout: 30000 });
    await page.waitForTimeout(600);
    esito.inglese = await leggiScheda();
  } catch (e) { eccezione = String(e).slice(0, 400); } finally {
    await page.evaluate(() => localStorage.setItem('ishtar:lingua', 'it')).catch(() => {});
    page.off('pageerror', suErrore); page.off('console', suConsole);
  }
  return { esito, errori, eccezione };
}
