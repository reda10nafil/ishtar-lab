// Campi personalizzati del catalogo (ticket 04 dei piani: CAT-02, CAT-03, CAT-07). Gli stessi controlli del server
// (backend/.../api/admin/ishtar/catalogo/campi.ts) per dire subito che cosa non va nella scheda e nell'importazione, con le
// stesse frasi: il pannello le traduce con dalServer() come quelle che arrivano dal server. Più i modelli per categoria,
// che il server manda con il catalogo e che si aggiungono solo quando qualcuno lo chiede in «Personalizza campi».

const PARTE = /^(\d{1,3}(?:[.,]\d{1,2})?)\s*%\s+(.+)$/;

/** Parti di una composizione («80% Lana, 20% Cashmere») o il primo errore: materiali diversi, somma esattamente 100. */
export function leggiComposizione(testo) {
  // Separatori: «;» o una virgola che non sta fra due cifre (33,33% è un numero, non due parti).
  const pezzi = String(testo ?? '').split(/;|(?<!\d),|,(?!\d)/).map(s => s.trim()).filter(Boolean);
  if (!pezzi.length) return { errore: 'indicare almeno un materiale' };
  const parti = [];
  for (const pezzo of pezzi) {
    const m = PARTE.exec(pezzo);
    if (!m) return { errore: `«${pezzo}» non è nella forma «80% Lana»` };
    const percentuale = Number(m[1].replace(',', '.')), materiale = m[2].trim();
    if (!(percentuale > 0) || percentuale > 100) return { errore: `percentuale non valida per ${materiale}` };
    if (parti.some(p => p.materiale.toLowerCase() === materiale.toLowerCase())) return { errore: `${materiale} è ripetuto` };
    parti.push({ percentuale, materiale });
  }
  const somma = Math.round(parti.reduce((s, p) => s + p.percentuale, 0) * 100) / 100;
  if (somma !== 100) return { errore: `le percentuali fanno ${String(somma).replace('.', ',')}%, non 100%` };
  return { parti };
}

/** Data AAAA-MM-GG che esiste davvero (niente 31 aprile). */
export function dataValida(testo) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(testo ?? ''));
  if (!m) return false;
  const [anno, mese, giorno] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(anno, mese - 1, giorno));
  return d.getUTCFullYear() === anno && d.getUTCMonth() === mese - 1 && d.getUTCDate() === giorno;
}

const numero = n => String(n).replace('.', ',');
const conUnita = (n, unita) => `${numero(n)}${unita ? ` ${unita}` : ''}`;

/** Errore di un valore non vuoto per il tipo del campo, o null. Un valore vuoto non si controlla qui. */
export function controllaValore(f, valore) {
  switch (f.type) {
    case 'number':
      if (typeof valore !== 'number' || !Number.isFinite(valore)) return `${f.label}: indicare un numero`;
      if (typeof f.min === 'number' && valore < f.min) return `${f.label}: almeno ${conUnita(f.min, f.unit)}`;
      if (typeof f.max === 'number' && valore > f.max) return `${f.label}: al massimo ${conUnita(f.max, f.unit)}`;
      return null;
    case 'boolean':
      return typeof valore === 'boolean' ? null : `${f.label}: indicare sì/no`;
    case 'select':
      return typeof valore === 'string' && (f.options ?? []).includes(valore) ? null : `${f.label}: valore non valido`;
    case 'date':
      return typeof valore === 'string' && dataValida(valore) ? null : `${f.label}: data non valida (AAAA-MM-GG)`;
    case 'color':
      return typeof valore === 'string' && /^#[0-9a-f]{6}$/i.test(valore) ? null : `${f.label}: colore non valido (#rrggbb)`;
    case 'composition': {
      if (typeof valore !== 'string') return `${f.label}: indicare la composizione, per esempio «80% Lana, 20% Cashmere»`;
      const esito = leggiComposizione(valore);
      return 'errore' in esito ? `${f.label}: ${esito.errore}` : null;
    }
    default:
      return typeof valore === 'string' ? null : `${f.label}: indicare un testo`;
  }
}

/** Etichetta con l'unità, se l'etichetta non la dice già («Lunghezza (cm)» resta com'è). */
export function conUnitaNellEtichetta(f, etichetta = f.label) {
  const u = String(f.unit ?? '').trim();
  return u && !etichetta.toLowerCase().includes(u.toLowerCase()) ? `${etichetta} (${u})` : etichetta;
}

const chiave = s => String(s ?? '').trim().toLocaleLowerCase('it');

/**
 * Campi di un modello da aggiungere alla configurazione: niente id già usati, né un campo con la stessa etichetta (o uno
 * dei suoi alias, come «Brand» per «Marchio») nella stessa categoria o valido per tutte. I campi già salvati non cambiano.
 * `alias` serve solo a questo confronto e non si salva.
 */
export function campiDaModello(modello, esistenti = []) {
  const ids = new Set(esistenti.map(f => f.id)), nuovi = [];
  for (const c of modello?.campi ?? []) {
    const vicini = [...esistenti, ...nuovi].filter(f => !f.category || !c.category || f.category === c.category).map(f => chiave(f.label));
    if (ids.has(c.id) || [c.label, ...(c.alias ?? [])].some(n => vicini.includes(chiave(n)))) continue;
    const { alias, ...campo } = c;
    nuovi.push({ ...campo, options: [...(campo.options ?? [])] });
    ids.add(c.id);
  }
  return nuovi;
}
