async (page) => {
  // Modello della prova della fase 1: `node tools/modifica-bundle.mjs prova [--finta]` lo copia in prova-fase1.js con le
  // modifiche ai bundle al posto del segnaposto. I bundle modificati arrivano al browser con page.route: i file del
  // pannello restano com'erano. Controlla menu, Settings e Help fissi, menu ridotto, foglio «More», briciola, titolo,
  // ricerca rapida e la scheda Packing board. Screenshot in outputs/riferimento-fase1/prova/.
  /*MODIFICHE*/
  const errori = [];
  page.on('pageerror', e => errori.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('requestfailed', r => errori.push('requestfailed: ' + r.url().slice(0, 120) + ' ' + (r.failure()?.errorText || '')));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(m.type() + ': ' + m.text().slice(0, 200)); });
  const OUT = 'C:/Users/reda_/Desktop/redx/outputs/riferimento-fase1/prova/';
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  await page.unrouteAll({ behavior: 'ignoreErrors' }); // rotte rimaste da una prova interrotta
  const rotte = [];
  for (const [nome, coppie] of Object.entries(MODIFICHE)) {
    const url = `**/ishtar-lab/assets/${nome}`;
    rotte.push(url);
    await page.route(url, async route => {
      const r = await route.fetch();
      const testo = await r.text();
      const giaApplicate = coppie.every(([, a]) => testo.includes(a)); // dopo `applica` i file serviti sono già modificati
      await route.fulfill({ response: r, body: giaApplicate ? testo : applicaModifiche(testo, coppie, nome), headers: { ...r.headers(), 'cache-control': 'no-store' } });
    });
  }
  // Moduli sempre freschi: cache del browser spenta (una rotta per ogni modulo apriva troppe connessioni al server).
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (FINTA) {
    const pagina = titolo => `import { nn as modulo, d as Testata, b as Schede } from '/ishtar-lab/assets/kit-BLRx7j0_.js';
const React = modulo(); const h = React.createElement;
export default function Prova({ sub }) {
  return h(React.Fragment, null, h(Testata, { title: '${titolo}', sub: 'Test page served with page.route.' }),
    '${titolo}' === 'Finances' ? h(Schede, { page: 'finances', sub, counts: { expenses: 3 } }) : null,
    h('section', { className: 'card', style: { padding: '24px' } }, 'Test content: ${titolo} / ' + (sub || '-')));
}`;
    for (const [file, titolo] of [['pagina-finanze.js', 'Finances'], ['pagina-fatture.js', 'Invoices']]) {
      const url = `**/ishtar-lab/moduli/${file}`;
      rotte.push(url);
      await page.route(url, r => r.fulfill({ contentType: 'text/javascript', body: pagina(titolo) }));
    }
  }
  const leggi = () => page.evaluate(() => {
    const box = e => { if (!e) return null; const b = e.getBoundingClientRect(); return b.height ? [Math.round(b.top), Math.round(b.bottom)] : null; };
    const pill = document.querySelector('.snav__pill');
    const corrente = document.querySelector('.snav__item[aria-current]');
    return {
      hash: location.hash, title: document.title,
      gruppi: [...document.querySelectorAll('.snav [role=group]')].map(g => g.querySelector('.snav__group')?.textContent + ': ' + [...g.querySelectorAll('.snav__label')].map(e => e.textContent).join(', ')),
      fondo: [...document.querySelectorAll('.snav-fondo .snav__item')].map(a => a.dataset.key + (a.getAttribute('aria-current') ? '*' : '')).join(', '),
      corrente: corrente?.dataset.key, correnteBox: box(corrente),
      pill: pill ? { opacita: getComputedStyle(pill).opacity, clip: pill.style.clipPath } : null,
      sottovoci: [...document.querySelectorAll('.snav__subs a')].map(a => a.textContent + (a.getAttribute('aria-current') ? '*' : '')).join(', '),
      h1: document.querySelector('.view h1')?.textContent, sub: document.querySelector('.view .phead p')?.textContent,
      azioni: [...document.querySelectorAll('.view .phead__actions button')].map(b => b.textContent.trim()).join(', '),
      schede: [...document.querySelectorAll('.view nav.tabs a')].map(a => a.textContent + (a.getAttribute('aria-current') ? '*' : '')).join(', '),
      briciola: [...document.querySelectorAll('.crumbs > *')].map(e => e.textContent).filter(Boolean).join(' › '),
      marchio: document.querySelector('.top__brand b')?.textContent,
      packing: !!document.querySelector('.view [data-il-packing]'),
      board: document.querySelector('.view [data-il-packing] .il-board') ? [...document.querySelectorAll('.view [data-il-packing] .lane')].map(l => (l.querySelector('.lane__head b, .lane__title, h3')?.textContent || '?') + ':' + l.querySelectorAll('.dcard').length).join(', ') : null,
      pagina: document.querySelector('.il-pagina')?.dataset.pagina || null,
      vista: document.querySelector('.il-pagina > section')?.dataset.vista || null,
      testo: (document.querySelector('.il-pagina')?.innerText || '').replace(/\s+/g, ' ').slice(0, 160),
      titoli: [...document.querySelectorAll('.view h1, .view h2')].filter(e => e.getBoundingClientRect().height).map(e => e.textContent).slice(0, 6).join(' | '),
      titoliNascosti: [...document.querySelectorAll('.view h1, .view h2')].filter(e => !e.getBoundingClientRect().height).map(e => e.textContent).slice(0, 6).join(' | '),
      scorrimentoMenu: Math.round(document.querySelector('.side .snav')?.scrollTop || 0),
      larghezzaPagina: document.documentElement.scrollWidth,
      settings: box(document.querySelector('.snav-fondo [data-key=settings], .snav [data-key=settings]')),
      help: box(document.querySelector('.snav-fondo [data-key=help], .snav [data-key=help]')),
      nav: box(document.querySelector('.snav')), goal: box(document.querySelector('.goal')), altezza: innerHeight,
    };
  });
  // goto su un altro frammento della stessa pagina non ricarica: `ricarica` passa da about:blank per un'apertura vera.
  const vai = async (hash, attesa = 1800, ricarica = false) => { if (ricarica) await page.goto('about:blank'); await page.goto(BASE + hash); await page.waitForTimeout(attesa); return leggi(); };
  const esiti = {};
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('about:blank');
  esiti.finances = await vai('#/finances', 3500);
  await page.screenshot({ path: OUT + 'finances-reale-1440.png' });
  esiti.speseDiretto = await vai('#/finances/expenses', 2500, true);
  esiti.fattureDiretto = await vai('#/invoices', 2500, true);
  await page.screenshot({ path: OUT + 'invoices-reale-1440.png' });
  esiti.vecchioFinance = await vai('#/analytics/finance', 2500, true);
  esiti.vecchioInvoices = await vai('#/analytics/invoices', 2500, true);
  await page.evaluate(() => { location.hash = '#/analytics/finance'; }); await page.waitForTimeout(1500);
  esiti.vecchioDaHashchange = await leggi();
  esiti.modalitaIniziale = await page.evaluate(() => window.IshtarModuli?.modalita);
  await page.evaluate(() => window.IshtarModuli.imposta('demo')); await page.waitForTimeout(1500);
  esiti.finances = await vai('#/finances/overview', 2500);
  await page.screenshot({ path: OUT + 'finances-1440.png' });
  await page.click('.view nav.tabs a[href="#/finances/payouts"]'); await page.waitForTimeout(1200);
  esiti.payouts = await leggi();
  await page.click('.snav a[href="#/invoices"]'); await page.waitForTimeout(1500);
  esiti.invoices = await leggi();
  await page.screenshot({ path: OUT + 'invoices-1440.png' });
  await page.click('.snav-fondo a[href="#/settings"]'); await page.waitForTimeout(1500);
  esiti.settings = await leggi();
  await page.screenshot({ path: OUT + 'settings-1440.png' });
  await page.click('.snav-fondo a[href="#/help"]'); await page.waitForTimeout(1500);
  esiti.help = await leggi();
  await page.click('.snav a[href="#/orders"]'); await page.waitForTimeout(1500);
  esiti.ritornoOrdini = await leggi();
  esiti.packing = await vai('#/orders/packing', 2500);
  await page.screenshot({ path: OUT + 'orders-packing-1440.png' });
  await page.keyboard.press('Control+k'); await page.waitForTimeout(800);
  await page.keyboard.type('inv'); await page.waitForTimeout(800);
  esiti.ricerca = await page.evaluate(() => [...document.querySelectorAll('.finder [role=option]')].map(e => e.textContent.trim()).slice(0, 8));
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  await page.setViewportSize({ width: 1280, height: 800 });
  esiti.menu1280 = await vai('#/orders/all', 2500);
  await page.screenshot({ path: OUT + 'menu-1280x800.png' });
  esiti.apps1280 = await vai('#/apps/installed', 2500, true);
  esiti.wholesale1280 = await vai('#/channels/wholesale');
  await page.screenshot({ path: OUT + 'wholesale-1280x800.png' });
  await page.setViewportSize({ width: 1100, height: 800 });
  esiti.ridotto = await vai('#/settings', 2500);
  esiti.ridottoVoci = await page.evaluate(() => [...document.querySelectorAll('.snav__item')].map(a => a.dataset.key + (a.getAttribute('aria-current') ? '*' : '') + ':' + (a.dataset.tip || '')).join(', '));
  await page.hover('.snav-fondo [data-key=help]'); await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + 'ridotto-1100.png' });
  await page.setViewportSize({ width: 820, height: 1180 });
  esiti.tablet = await vai('#/finances/expenses', 2500);
  await page.screenshot({ path: OUT + 'expenses-820.png' });
  esiti.tabletFatture = await vai('#/invoices', 2000);
  await page.screenshot({ path: OUT + 'invoices-820.png' });
  esiti.tabletPacking = await vai('#/orders/packing', 2000);
  await page.screenshot({ path: OUT + 'orders-packing-820.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  esiti.telefono = await vai('#/finances/payouts', 2500);
  await page.click('.tabbar__more'); await page.waitForTimeout(1200);
  esiti.more = await page.evaluate(() => [...document.querySelectorAll('.allpages__area')].map(s => s.querySelector('.allpages__head b')?.textContent + (s.classList.contains('is-on') ? '*' : '') + (s.querySelector('.allpages__subs') ? ' [' + [...s.querySelectorAll('.allpages__subs a')].map(a => a.textContent + (a.getAttribute('aria-current') ? '*' : '')).join(', ') + ']' : '')));
  await page.screenshot({ path: OUT + 'more-390.png' });
  await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(800);
  esiti.foglioDopoAllargamento = await page.evaluate(() => ({ aperto: !!document.querySelector('.drawer'), velo: !!document.querySelector('.scrim, .drawer__scrim, .veil') }));
  await page.screenshot({ path: OUT + 'foglio-dopo-allargamento-1440.png' });
  await page.evaluate(() => window.IshtarModuli.imposta('reale')); await page.waitForTimeout(2500);
  esiti.modalitaFinale = await page.evaluate(() => window.IshtarModuli?.modalita);
  for (const url of rotte) await page.unroute(url);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: false }); await cdp.detach();
  await page.goto('about:blank');
  return { esiti, errori };
}
