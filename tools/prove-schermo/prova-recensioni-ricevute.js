// Ticket 23, passaggi A e B (23/12/2026): recensione eliminata per sempre, avviso «da approvare» nella campanella, file
// della ricevuta di una spesa. Vale in demo e in «Dati reali»: qui le letture di recensioni, avvisi e spese ricevono dati
// finti da un piccolo server in memoria e ogni scrittura si ferma prima del ponte. Nulla arriva al database.
// Uso: node tools/prove-schermo/esegui.mjs demo|reale tools/prove-schermo/prova-recensioni-ricevute.js
async (page) => {
  const errori = [], inattese = [], scritture = [], controlli = [];
  const ok = (cosa, vero, dettaglio) => controlli.push(`${vero ? 'ok' : 'NO'} ${cosa}${vero || dettaglio === undefined ? '' : ` → ${JSON.stringify(dettaglio)}`}`);
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) errori.push(`${m.type()}: ${m.text()}`); });
  const attesa = ms => page.waitForTimeout(ms);
  const reale = await page.evaluate(() => window.IshtarModuli.modalita === 'reale');
  const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const prodotto = await page.evaluate(async () => (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.products[0]?.id);

  const iso = giorni => new Date(Date.now() - giorni * 864e5).toISOString();
  const rec = (id, voto, stato, testo, risposta = null) => ({ id, prodotto_id: prodotto, cliente_id: null, ordine_id: null, nome: `Cliente ${id.slice(-1)}`, voto, titolo: null, testo, stato, fonte: 'email', acquisto_verificato: false, risposta, risposta_il: risposta && iso(1), pubblicata_il: stato === 'pubblicata' ? iso(2) : null, creata_il: iso(3) });
  const finto = {
    recensioni: [rec('rcn_a', 4, 'in_attesa', 'Bella borsa'), rec('rcn_b', 5, 'pubblicata', 'Ottima', 'Grazie')],
    spese: [{ id: 'spe_a', data: '2026-12-10', fornitore: 'Tessuti Prova', categoria: 'merce', importo: 120, iva: null, ricevuta: false, file: null, nota: null, creata_il: iso(10) }],
    byte: null, rotto: false,
  };
  const json = (route, dati, stato = 200) => route.fulfill({ status: stato, contentType: 'application/json', body: JSON.stringify(dati) });
  await page.context().route('**/api/**', async route => {
    const r = route.request(), metodo = r.method(), via = new URL(r.url()).pathname;
    if (reale && metodo === 'GET') {
      if (via === '/api/m/recensioni') return json(route, { recensioni: finto.recensioni, riepilogo: {} });
      if (via === '/api/m/spese') return json(route, { spese: finto.spese });
      if (via === '/api/m/avvisi') return json(route, { avvisi: finto.recensioni.filter(x => x.stato === 'in_attesa').map(x => ({ chiave: `recensione:${x.id}`, titolo: `New ${x.voto}-star review from ${x.nome}`, dettaglio: x.testo, a: '/recensioni', quando: x.creata_il, gravita: 'attesa', letto: false })) });
      if (/\/ricevuta$/.test(via)) return finto.byte ? route.fulfill({ status: 200, contentType: finto.tipo, body: finto.byte }) : json(route, { message: 'Receipt not found' }, 404);
    }
    if (metodo === 'GET') return route.continue();
    const corpo = r.postDataJSON?.() ?? null;
    if (via === '/api/backup/stato-browser') return json(route, { salvato: 'finta' });
    if (!reale) { inattese.push(`${metodo} ${via}`); return json(route, { message: 'bloccata dalla prova' }, 503); }
    scritture.push(`${metodo} ${via}${corpo && !corpo.contenuto ? ' ' + JSON.stringify(corpo) : corpo ? ` file ${corpo.nome}` : ''}`);
    if (via === '/api/m/avvisi/letti') return json(route, {});
    let m;
    if ((m = /^\/api\/m\/recensioni\/(\w+)$/.exec(via)) && metodo === 'DELETE') { finto.recensioni = finto.recensioni.filter(x => x.id !== m[1]); return json(route, { id: m[1], eliminata: true }); }
    if ((m = /^\/api\/m\/spese\/(\w+)\/ricevuta$/.exec(via))) {
      if (finto.rotto) return json(route, { message: 'Archivio spento' }, 500);
      const s = finto.spese.find(x => x.id === m[1]);
      finto.byte = metodo === 'DELETE' ? null : Buffer.from(corpo.contenuto, 'base64');
      finto.tipo = finto.byte?.[0] === 0x89 ? 'image/png' : 'application/pdf';
      Object.assign(s, metodo === 'DELETE' ? { ricevuta: false, file: null } : { ricevuta: true, file: { nome: corpo.nome, tipo: finto.tipo, byte: finto.byte.length } });
      return json(route, { spesa: s });
    }
    if (via === '/api/m/spese' && metodo === 'POST') { const s = { id: `spe_n${finto.spese.length}`, file: null, creata_il: iso(0), ...corpo }; finto.spese.unshift(s); return json(route, { spesa: s }, 201); }
    if ((m = /^\/api\/m\/spese\/(\w+)$/.exec(via)) && metodo === 'POST') { Object.assign(finto.spese.find(x => x.id === m[1]), corpo); return json(route, { spesa: {} }); }
    inattese.push(`${metodo} ${via}`);
    return json(route, { message: 'non prevista' }, 503);
  });
  const vai = async h => { await page.goto('http://127.0.0.1:4273/ishtar-lab/' + h); await page.reload(); await page.waitForFunction(() => window.IshtarModuli?.modalita === 'demo' || window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 }); await attesa(1300); };
  const avviso = async () => (await page.locator('.toast, [data-sonner-toast], .toasts > *').allInnerTexts()).join(' | ');

  /* Avviso nella campanella: porta alla pagina delle recensioni. */
  await vai('#/home');
  if (reale) {
    await page.locator('button[aria-label*="otific"]').first().click(); await attesa(600);
    const voce = page.locator('.notice', { hasText: 'Nuova recensione da 4 stelle di Cliente a' });
    ok('avviso della recensione da approvare, in italiano', await voce.count() === 1, await page.locator('.notices').innerText().catch(() => null));
    if (await voce.count()) { await voce.click(); await attesa(1200); }
    ok('l’avviso apre Clienti › Recensioni', page.url().endsWith('#/customers/reviews'), page.url());
  }

  /* Eliminazione definitiva. */
  await vai('#/customers/reviews');
  const schede = page.locator('.il-rec__scheda');
  const quante = await schede.count();
  const prima = schede.first(), id = await prima.getAttribute('data-id');
  await prima.locator('[data-azione="elimina"]').click(); await attesa(300);
  const d = page.locator('dialog.il-board-dialog');
  ok('chiede conferma e parte da «Torna indietro»', await d.count() === 1 && await page.evaluate(() => document.activeElement?.hasAttribute('data-no')), await d.innerText().catch(() => null));
  await page.keyboard.press('Escape'); await attesa(300);
  ok('Esc non elimina e il fuoco torna al cestino', await schede.count() === quante && await page.evaluate(() => document.activeElement?.dataset.azione === 'elimina') && !scritture.some(x => x.startsWith('DELETE')));
  await page.locator(`.il-rec__scheda[data-id="${id}"] [data-azione="elimina"]`).click(); await attesa(300);
  await d.locator('[type="submit"]').click(); await attesa(1200);
  ok('la recensione sparisce e una sola', await schede.count() === quante - 1 && await page.locator(`.il-rec__scheda[data-id="${id}"]`).count() === 0, await schede.count());
  ok('avviso «Recensione eliminata.»', /Recensione eliminata\./.test(await page.locator('body').innerText()));
  ok('il fuoco resta nella pagina', await page.evaluate(() => !!document.activeElement?.closest('.il-rec')), await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120)));
  await vai('#/customers/reviews');
  ok('dopo la ricarica non torna', await page.locator(`.il-rec__scheda[data-id="${id}"]`).count() === 0 && await schede.count() === quante - 1, await schede.count());
  if (reale) ok('un solo DELETE, della recensione confermata', JSON.stringify(scritture.filter(x => x.startsWith('DELETE'))) === JSON.stringify([`DELETE /api/m/recensioni/${id}`]), scritture);

  /* Ricevuta dalla riga. */
  await vai('#/finances/expenses');
  const senza = page.locator('.il-fin__registro tr', { has: page.locator('[data-allega]') }).first();
  const spesa = await senza.getAttribute('data-id');
  const riga = page.locator(`.il-fin__registro tr[data-id="${spesa}"]`);
  const scegli = async (bottone, file) => { const [fc] = await Promise.all([page.waitForEvent('filechooser'), bottone.click()]); await fc.setFiles(file); await attesa(1300); };
  await scegli(riga.locator('[data-allega]'), { name: 'finta.pdf', mimeType: 'application/pdf', buffer: Buffer.from('<svg onload=alert(1)>') });
  ok('un file che non è PDF o foto si rifiuta prima dell’invio', /Si possono allegare solo PDF/.test(await page.locator('body').innerText()) && !scritture.some(x => /ricevuta/.test(x)), scritture);
  await scegli(riga.locator('[data-allega]'), { name: 'fattura dicembre.pdf', mimeType: 'application/pdf', buffer: PDF });
  ok('allegata dalla riga: la pillola diventa «Allegata»', /Allegata/.test(await riga.innerText()) && await riga.locator('[data-spunta]').count() === 0, await riga.innerText());
  ok('il fuoco torna sulla pillola del file', await page.evaluate(() => document.activeElement?.hasAttribute('data-apri-file')), await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120)));
  await riga.locator('[data-apri-file]').click(); await attesa(900);
  const f = page.locator('dialog.il-fin-dialog');
  ok('il PDF si apre nel pannello', await f.locator('iframe').count() === 1 && /fattura dicembre\.pdf · 1 KB/.test(await f.innerText()), await f.innerText().catch(() => null));
  const [scarico] = await Promise.all([page.waitForEvent('download'), f.locator('a[download]').click()]);
  ok('«Scarica» usa il nome del file', scarico.suggestedFilename() === 'fattura dicembre.pdf', scarico.suggestedFilename());
  await page.keyboard.press('Escape'); await attesa(300);

  /* Dalla finestra: sostituire, e togliere solo salvando. */
  await riga.locator('[data-modifica]').click(); await attesa(400);
  ok('con il file la spunta è fissa', await f.locator('[name="receipt"]').isDisabled() && await f.locator('[name="receipt"]').isChecked());
  await scegli(f.locator('[data-scegli]'), { name: 'foto.png', mimeType: 'image/png', buffer: PNG });
  await f.locator('[type="submit"]').click(); await attesa(1500);
  await riga.locator('[data-apri-file]').click(); await attesa(900);
  ok('sostituita con una foto, che si vede', await f.locator('img').evaluate(i => i.naturalWidth === 1).catch(() => false), await f.innerText().catch(() => null));
  await f.locator('[data-indietro]').click(); await attesa(300);
  await riga.locator('[data-modifica]').click(); await attesa(400);
  await f.locator('[data-leva]').click(); await f.locator('[data-indietro]').click(); await attesa(300);
  ok('«Annulla» non toglie il file', /Allegata/.test(await riga.innerText()));
  await riga.locator('[data-modifica]').click(); await attesa(400);
  await f.locator('[data-leva]').click(); await f.locator('[type="submit"]').click(); await attesa(1500);
  ok('tolta salvando: la spesa torna senza ricevuta', /Manca/.test(await riga.innerText()) && await riga.locator('[data-allega]').count() === 1, await riga.innerText());

  /* Spesa nuova con il file. */
  await page.locator('[data-il-azione="nuova-spesa"]').click(); await attesa(400);
  await f.locator('[name="supplier"]').fill('Fornitore Nuovo'); await f.locator('[name="amount"]').fill('33.5');
  await scegli(f.locator('[data-scegli]'), { name: 'scontrino.png', mimeType: 'image/png', buffer: PNG });
  await f.locator('[type="submit"]').click(); await attesa(1800);
  const nuova = page.locator('.il-fin__registro tr', { hasText: 'Fornitore Nuovo' });
  ok('spesa nuova registrata con la sua ricevuta', await nuova.count() === 1 && /Allegata/.test(await nuova.innerText()), await nuova.allInnerTexts());
  await vai('#/finances/expenses');
  ok('dopo la ricarica il file c’è ancora', /Allegata/.test(await nuova.innerText()));
  await nuova.locator('[data-apri-file]').click(); await attesa(900);
  ok('e si apre', await f.locator('img').evaluate(i => i.naturalWidth === 1).catch(() => false));
  await page.keyboard.press('Escape'); await attesa(300);

  /* Archivio che non risponde: la spesa resta com'era e si dice perché. */
  if (reale) {
    finto.rotto = true;
    await scegli(riga.locator('[data-allega]'), { name: 'x.pdf', mimeType: 'application/pdf', buffer: PDF });
    ok('se l’archivio non risponde lo dice e la riga resta senza file', /Il file non è stato salvato: Archivio spento/.test(await page.locator('body').innerText()) && /Manca/.test(await riga.innerText()), await riga.innerText());
    const i = errori.findIndex(x => /500/.test(x)); if (i >= 0) errori.splice(i, 1); // l'errore voluto della prova
  } else await nuova.locator('[data-modifica]').click().then(async () => { await attesa(400); await f.locator('[data-elimina]').click(); await attesa(300); await f.locator('[data-conferma]').click(); await attesa(1300); ok('spesa demo eliminata', await nuova.count() === 0); });
  return { modo: reale ? 'reale' : 'demo', falliti: controlli.filter(x => x.startsWith('NO')), superati: controlli.filter(x => x.startsWith('ok')).length, scritture, inattese, errori };
}
