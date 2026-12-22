async (page) => {
  // Fase 1, primo passo (21/12): pagine Finances e Invoices finte, servite con page.route. Kit e index vengono
  // modificati solo nella risposta al browser; nessun file del pannello viene toccato. Controlla menu, menu ridotto,
  // foglio «More» del telefono, briciola, titolo, ricerca rapida e la scheda #/orders/packing.
  const errori = [];
  page.on('pageerror', e => errori.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(m.type() + ': ' + m.text().slice(0, 200)); });
  const OUT = 'C:/Users/reda_/Desktop/redx/outputs/riferimento-fase1/prova/';
  const sostituisci = (testo, coppie, nome) => {
    for (const [da, a] of coppie) {
      const n = testo.split(da).length - 1;
      if (n !== 1) throw new Error(`${nome}: «${da.slice(0, 60)}» compare ${n} volte`);
      testo = testo.replace(da, a);
    }
    return testo;
  };
  const KIT = [
    ['To=[`home`,`orders`,`products`,`customers`,`chats`,`analytics`,`marketing`,`discounts`,',
     'To=[`home`,`orders`,`products`,`customers`,`chats`,`analytics`,`marketing`,`finances`,`invoices`,`discounts`,'],
    ['var wo={orders:[{id:`all`,label:`All orders`},',
     'var wo={orders:[{id:`all`,label:`All orders`},{id:`packing`,label:`Packing board`},'],
    ['analytics:[{id:`sales`,label:`Sales`},',
     'finances:[{id:`overview`,label:`Profit & loss`},{id:`payouts`,label:`Payouts`},{id:`expenses`,label:`Expenses`}],analytics:[{id:`sales`,label:`Sales`},'],
  ];
  const INDEX = [
    ['chats:()=>Ct(()=>import(`../chat/chat.js`),__vite__mapDeps([1])),',
     'chats:()=>Ct(()=>import(`../chat/chat.js`),__vite__mapDeps([1])),finances:()=>Ct(()=>import(`../moduli/pagina-prova.js`),__vite__mapDeps([1])),invoices:()=>Ct(()=>import(`../moduli/pagina-prova.js`),__vite__mapDeps([1])),'],
    [',{key:`discounts`,page:`discounts`,label:`Discounts`,icon:`tag`,subs:!0}]},',
     ']},{label:`Money`,items:[{key:`finances`,page:`finances`,label:`Finances`,icon:`wallet`,subs:!0},{key:`invoices`,page:`invoices`,label:`Invoices`,icon:`file`},{key:`discounts`,page:`discounts`,label:`Discounts`,icon:`tag`,subs:!0}]},'],
    ['marketing:`Marketing`,discounts:`Discounts`,apps:`Apps`,channels:`Sales channels`',
     'marketing:`Marketing`,finances:`Finances`,invoices:`Invoices`,discounts:`Discounts`,apps:`Apps`,channels:`Sales channels`'],
    ['[`marketing`,`Marketing`,`megaphone`],[`discounts`,`Discounts`,`tag`],',
     '[`marketing`,`Marketing`,`megaphone`],[`finances`,`Finances`,`wallet`],[`invoices`,`Invoices`,`file`],[`discounts`,`Discounts`,`tag`],'],
  ];
  const PAGINA = `
import { nn as modulo, d as Testata, b as Schede } from '/ishtar-lab/assets/kit-BLRx7j0_.js';
const React = modulo();
const h = React.createElement;
export default function Prova({ page, sub }) {
  const pagina = location.hash.split('/')[1];
  const titolo = pagina === 'invoices' ? 'Invoices' : 'Finances';
  return h(React.Fragment, null,
    h(Testata, { title: titolo, sub: 'Pagina di prova servita con page.route.' }),
    pagina === 'finances' ? h(Schede, { page: 'finances', sub, counts: { expenses: 3 } }) : null,
    h('section', { className: 'card', style: { padding: '24px' } }, 'Contenuto di prova: ' + titolo + ' / ' + (sub || '-')));
}`;
  await page.route('**/ishtar-lab/assets/kit-BLRx7j0_.js', async route => {
    const r = await route.fetch();
    await route.fulfill({ response: r, body: sostituisci(await r.text(), KIT, 'kit'), headers: { ...r.headers(), 'cache-control': 'no-store' } });
  });
  await page.route('**/ishtar-lab/assets/index-Bjs79DLG.js', async route => {
    const r = await route.fetch();
    await route.fulfill({ response: r, body: sostituisci(await r.text(), INDEX, 'index'), headers: { ...r.headers(), 'cache-control': 'no-store' } });
  });
  await page.route('**/ishtar-lab/moduli/pagina-prova.js', r => r.fulfill({ contentType: 'text/javascript', body: PAGINA }));

  const leggi = () => page.evaluate(() => {
    const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; };
    return {
      hash: location.hash, title: document.title,
      gruppi: [...document.querySelectorAll('.snav [role=group]')].map(g => g.querySelector('.snav__group')?.textContent + ': ' + [...g.querySelectorAll('.snav__label')].map(e => e.textContent).join(', ')),
      corrente: document.querySelector('.snav__item[aria-current]')?.dataset.key,
      sottovoci: [...document.querySelectorAll('.snav__subs a')].map(a => a.textContent + (a.getAttribute('aria-current') ? '*' : '')).join(', '),
      h1: document.querySelector('.view h1')?.textContent, sub: document.querySelector('.view .phead p')?.textContent,
      schede: [...document.querySelectorAll('.view nav.tabs a')].map(a => a.textContent + (a.getAttribute('aria-current') ? '*' : '')).join(', '),
      briciola: document.querySelector('.crumbs')?.textContent, marchio: document.querySelector('.top__brand b')?.textContent,
      corpo: document.querySelector('.view section.card')?.textContent?.slice(0, 80),
      settings: r(document.querySelector('.snav__item[data-key=settings]')), help: r(document.querySelector('.snav__item[data-key=help]')),
      nav: r(document.querySelector('.snav')), piede: r(document.querySelector('.side__foot')),
    };
  });
  const esiti = {};
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('about:blank');
  await page.goto('http://127.0.0.1:4273/ishtar-lab/#/finances');
  await page.waitForTimeout(3500);
  esiti.finances = await leggi();
  await page.screenshot({ path: OUT + 'finances-1440.png' });
  await page.click('.view nav.tabs a[href="#/finances/payouts"]'); await page.waitForTimeout(1200);
  esiti.payouts = await leggi();
  await page.click('.snav a[href="#/invoices"]'); await page.waitForTimeout(1500);
  esiti.invoices = await leggi();
  await page.screenshot({ path: OUT + 'invoices-1440.png' });
  await page.goto('http://127.0.0.1:4273/ishtar-lab/#/orders/packing'); await page.waitForTimeout(2000);
  esiti.packing = await leggi();
  await page.screenshot({ path: OUT + 'orders-packing-1440.png' });
  // Ricerca rapida
  await page.keyboard.press('Control+k'); await page.waitForTimeout(800);
  await page.keyboard.type('fin'); await page.waitForTimeout(800);
  esiti.ricerca = await page.evaluate(() => [...document.querySelectorAll('.finder [role=option], .finder li, .finder button')].map(e => e.textContent.trim()).filter(Boolean).slice(0, 12));
  await page.screenshot({ path: OUT + 'ricerca-1440.png' });
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  // 1280×800: Settings e Help con le sottovoci di Orders aperte
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('http://127.0.0.1:4273/ishtar-lab/#/orders/all'); await page.waitForTimeout(2500);
  esiti.menu1280 = await leggi();
  await page.screenshot({ path: OUT + 'menu-1280x800.png' });
  // Menu ridotto (sotto 1280 il pannello passa da solo alle icone)
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.goto('http://127.0.0.1:4273/ishtar-lab/#/finances/expenses'); await page.waitForTimeout(2500);
  esiti.ridotto = await page.evaluate(() => ({ rail: document.documentElement.classList.contains('is-rail'),
    voci: [...document.querySelectorAll('.snav__item')].map(a => a.dataset.key + (a.getAttribute('aria-current') ? '*' : '') + ':' + (a.dataset.tip || '')).join(', ') }));
  await page.hover('.snav__item[data-key=finances]'); await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + 'ridotto-1100.png' });
  // Telefono: foglio «More»
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://127.0.0.1:4273/ishtar-lab/#/finances/payouts'); await page.waitForTimeout(2500);
  esiti.telefono = await leggi();
  await page.click('.tabbar__more'); await page.waitForTimeout(1200);
  esiti.more = await page.evaluate(() => [...document.querySelectorAll('.allpages__area')].map(s => s.querySelector('.allpages__head b')?.textContent + (s.classList.contains('is-on') ? '*' : '') + ' [' + [...s.querySelectorAll('.allpages__subs a')].map(a => a.textContent + (a.getAttribute('aria-current') ? '*' : '')).join(', ') + ']'));
  await page.screenshot({ path: OUT + 'more-390.png' });
  await page.unroute('**/ishtar-lab/assets/kit-BLRx7j0_.js');
  await page.unroute('**/ishtar-lab/assets/index-Bjs79DLG.js');
  await page.unroute('**/ishtar-lab/moduli/pagina-prova.js');
  await page.setViewportSize({ width: 1440, height: 900 });
  return { esiti, errori };
}
