// 23/12/2026: una demo nata aprendo il pannello su «Dati reali» deve avere le stesse date di una demo aperta per prima.
// In un contesto nuovo (profilo vuoto) confronta gli ordini delle due, controlla che nessun evento venga prima del suo
// ordine e cerca nelle pagine «tra N giorni» e date di dicembre. Mezzo minuto; niente si scrive.
// Uso: browser_run_code_unsafe con filename. Attesi: prima 0, date solo dove la demo le ha di suo (campagna del 5 dic).
async (page) => {
  const ferma = r => (r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 403, contentType: 'application/json', body: '{}' }));
  const ctx = await page.context().browser().newContext(), esito = { pagine: {} };
  await ctx.route('**/api/**', ferma);
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/#';
  const leggi = p => p.evaluate(async () => {
    const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js');
    return { ora: k.gt(), l: k.wt.orders.map(o => ({ chiave: `${o.channel}|${o.customer ?? o.stockist ?? ''}|${o.t}`, id: o.id, t: o.t, e: o.events.map(e => e.t) })) };
  });
  try {
    const p = await ctx.newPage(), vai = async via => { await p.goto('about:blank'); await p.goto(BASE + via); await p.waitForTimeout(2300); };
    await p.goto(BASE + '/home'); await p.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 }); await p.waitForTimeout(500);
    await p.evaluate(() => IshtarModuli.imposta('demo')); await p.waitForTimeout(1500);
    for (const via of ['/home', '/orders/all', '/orders/drafts', '/orders/returns', '/orders/packing', '/customers/people', '/channels/wholesale', '/marketing/campaigns', '/discounts/codes']) {
      await vai(via);
      esito.pagine[via] = await p.evaluate(() => [location.hash, document.querySelector('.view h1')?.innerText ?? null, [...new Set((document.querySelector('.view')?.innerText ?? '').match(/tra \d+ (giorni|mesi|settimane)|\b\d{1,2} (dic|gen)\w*/g) ?? [])].slice(0, 6)]);
    }
    const a = await leggi(p);
    await p.evaluate(() => localStorage.removeItem('lumelle:data')); await vai('/home');
    const b = await leggi(p), nati = new Map(b.l.map(o => [o.chiave, o]));
    esito.prima = a.l.filter(o => o.e.some(t => t < o.t)).length;
    esito.uguali = a.l.filter(o => String(nati.get(o.chiave)?.e) === String(o.e)).length;
    esito.diversi = a.l.filter(o => String(nati.get(o.chiave)?.e) !== String(o.e)).map(o => o.id);
    esito.voci = await p.evaluate(() => [...document.querySelectorAll('a[href*="wholesale"]')].map(e => e.getAttribute('href')));
  } finally { await ctx.close(); }
  return esito;
}
