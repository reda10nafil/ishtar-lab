// Ticket 18 (23/12/2026): gesti di menu, «Crea», ricerca, barra del telefono e contatore delle chat, in demo (o in «Dati
// reali», dove salta ciò che è solo della demo). Prima: chat-finte.js attivo (ferma anche ogni scrittura). Circa 40 secondi.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', esito = {}, errori = [];
  const vista = page.viewportSize(), chat = page.context().__chat;
  if (!chat) return 'manca chat-finte.js';
  const suE = e => errori.push('pageerror: ' + e.message), suC = m => { if (['error', 'warning'].includes(m.type())) errori.push(m.text().slice(0, 160)); };
  page.on('pageerror', suE); page.on('console', suC);
  const apri = async (dove, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.goto('about:blank'); await page.goto(`${BASE}#/${dove}`, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('.view > *', { timeout: 20000 }); await page.waitForTimeout(1800); };
  const finestra = () => page.evaluate(() => { const d = document.querySelector('.il-modal, dialog[open], [role="dialog"]'); return { indirizzo: location.hash, titolo: d?.querySelector('h2,h3')?.textContent ?? null, fuoco: document.activeElement?.getAttribute('name') ?? document.activeElement?.dataset?.ilAzione ?? document.activeElement?.tagName, avviso: [...document.querySelectorAll('.toast, .il-avviso')].map(e => e.textContent.trim().slice(0, 90)).join(' | ') || null }; });
  const numero = s => page.evaluate(x => { const e = document.querySelector(x); return e && e.getClientRects().length ? e.textContent : null; }, s);
  try {
    esito.modalita = await page.evaluate(() => IshtarModuli.modalita);
    // Crea › Fattura dalla Panoramica, con la tastiera (N).
    await apri('home', 1440, 900);
    await page.keyboard.press('n'); await page.waitForTimeout(500);
    esito.crea = await page.evaluate(() => [...document.querySelectorAll('.pop [role="menuitem"], .pop button')].map(e => e.textContent));
    await page.locator('.pop').getByText(/^(Fattura|Invoice)$/).click(); await page.waitForTimeout(1800);
    esito.fattura = await finestra();
    await page.keyboard.press('Escape'); await page.waitForTimeout(700);
    esito.dopoEsc = await finestra();
    // Ricerca rapida › Nuova fattura, partendo dalla scheda di una fattura aperta.
    // La demo non ha fatture: se ne crea una (solo in demo, resta nel browser finché non si ripassa dai dati reali).
    if (esito.modalita === 'demo') {
      await page.click('[data-il-azione="nuova-fattura"]'); await page.waitForTimeout(500);
      await page.fill('[name=desc]', 'Prova menu'); await page.fill('[name=price]', '10'); await page.click('[data-come="inviata"]'); await page.waitForTimeout(1200);
      await page.locator('.il-pagina').getByText(/20\d\d[-/]\d+/).first().click(); await page.waitForTimeout(1500);
      esito.schedaAperta = await finestra();
    }
    await page.keyboard.press('Control+k'); await page.waitForTimeout(600); await page.keyboard.type('nuova fatt'); await page.waitForTimeout(500);
    esito.trovate = await page.evaluate(() => [...document.querySelectorAll('.finder__item')].map(e => e.textContent).slice(0, 4));
    await page.keyboard.press('Enter'); await page.waitForTimeout(2200);
    esito.daRicerca = await finestra();
    await page.keyboard.press('Escape'); await page.waitForTimeout(700);
    // Suggerimento sul contatore: menu largo e menu a icone.
    await apri('home', 1440, 900);
    await page.hover('.side [data-key="products"] .snav__count').catch(() => {}); await page.waitForTimeout(400);
    esito.tipLargo = await numero('.tip');
    esito.prodotti = await page.evaluate(() => ({ menu: document.querySelector('.side [data-key="products"] .snav__count')?.textContent ?? '0', dashboard: document.querySelectorAll('.low .low__row, .low li, .low .cell').length }));
    await apri('home', 820, 1180);
    await page.hover('.side [data-key="orders"]'); await page.waitForTimeout(400);
    esito.tipIcone = await numero('.tip');
    // Verso del passaggio: posizione orizzontale della pagina nuova nei primi istanti (positiva = arriva da destra).
    await apri('discounts', 1440, 900);
    esito.verso = {};
    for (const [da, a] of [['discounts', 'chats'], ['chats', 'channels/till'], ['channels/till', 'marketing'], ['marketing', 'products']]) {
      esito.verso[`${da} → ${a}`] = await page.evaluate(dove => new Promise(fine => {
        const xs = []; location.hash = `#/${dove}`;
        const t0 = performance.now(), passo = () => { for (const e of [document.querySelector('.view'), ...document.querySelectorAll('.view > *')]) { const m = new DOMMatrix(getComputedStyle(e).transform); if (Math.abs(m.e) > 0.5) xs.push(Math.round(m.e)); } performance.now() - t0 < 700 ? requestAnimationFrame(passo) : fine(xs.length ? [xs[0], xs[Math.floor(xs.length / 2)], xs.at(-1)] : 'nessuno spostamento'); }; passo();
      }), a); await page.waitForTimeout(600);
    }
    // Chat: il numero cambia da solo quando arriva un messaggio e scende quando si legge, su menu, telefono e «Altro».
    await apri('home', 390, 844);
    const sulTelefono = () => numero('.tabbar .ibtn__badge');
    esito.telefono = { prima: await sulTelefono() };
    chat.arriva('cv_3', 'Ci siete?');
    await page.evaluate(() => dispatchEvent(new Event('online'))); await page.waitForTimeout(1500);
    esito.telefono.arriva = await sulTelefono();
    await page.click('.tabbar [data-id="chats"]'); await page.waitForTimeout(2200);
    esito.telefono.pagina = await page.evaluate(() => [location.hash, document.querySelector('.tabbar [aria-current="page"]')?.textContent]);
    await page.getByText('Ci siete?').first().click(); await page.waitForTimeout(2500);
    esito.telefono.letta = await sulTelefono();
    await page.screenshot({ path: 'outputs/riferimento-t18/nostro/it/chat-aperta-390.png' });
    await page.click('.tabbar__more'); await page.waitForTimeout(900);
    esito.telefono.altro = await page.evaluate(() => [...document.querySelectorAll('.allpages__head')].filter(e => e.querySelector('.snav__count')).map(e => e.textContent));
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    await page.click('.me'); await page.waitForTimeout(500);
    esito.telefono.tema = await page.evaluate(() => [...document.querySelectorAll('.pop button')].map(e => e.textContent).slice(0, 3));
    await page.keyboard.press('Escape');
    // Analisi non è più nella barra: resta accesa «Altro».
    await apri('analytics/sales', 390, 844);
    esito.telefono.analisi = await page.evaluate(() => document.querySelector('.tabbar [aria-current="page"]')?.textContent);
  } catch (e) { esito.eccezione = String(e).slice(0, 500); } finally {
    page.off('pageerror', suE); page.off('console', suC);
    if (vista) await page.setViewportSize(vista);
  }
  return { ...esito, scritture: chat.scritture, errori: [...new Set(errori)] };
}
