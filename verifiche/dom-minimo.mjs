// Pagina minima per provare in Node un pezzo d'interfaccia scritto con innerHTML (moduli/attese-elenco.js): elementi, testo,
// attributi, selettori semplici, fuoco e clic. Il fuoco si comporta come nel browser: un elemento tolto dalla pagina lo perde.
// Aspetto, scorrimento e lettori di schermo si provano a schermo (tools/prove-schermo).
const SENZA_CHIUSURA = new Set(['br', 'hr', 'img', 'input']);
const leggi = s => s.replace(/&(lt|gt|quot|#39|amp);/g, (_, e) => ({ lt: '<', gt: '>', quot: '"', '#39': "'", amp: '&' }[e]));

export function pagina() {
  const doc = { activeElement: null, body: null };
  // Un selettore semplice: tag, .classe, [attributo], [attributo="valore"], :not(:disabled).
  const vale = (el, sel) => {
    const abilitato = sel.includes(':not(:disabled)'), s = sel.replace(':not(:disabled)', '').trim();
    if (abilitato && el.disabled) return false;
    const tag = /^[a-z][a-z0-9]*/i.exec(s)?.[0];
    if (tag && tag.toLowerCase() !== el.tag) return false;
    for (const [, c] of s.matchAll(/\.([\w-]+)/g)) if (!(el.attributi.get('class') ?? '').split(/\s+/).includes(c)) return false;
    for (const [, k, , v] of s.matchAll(/\[([\w-]+)(="([^"]*)")?\]/g)) if (!el.attributi.has(k) || (v !== undefined && el.attributi.get(k) !== v)) return false;
    return true;
  };
  class Elemento {
    constructor(tag) { this.tag = tag; this.attributi = new Map(); this.figli = []; this.sopra = null; this.ascolti = []; }
    get isConnected() { return this === doc.body || !!this.sopra?.isConnected; }
    get lastElementChild() { return this.figli.filter(x => x instanceof Elemento).at(-1) ?? null; }
    get dataset() { return new Proxy({}, { get: (_, k) => this.attributi.get(`data-${String(k).replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`) }); }
    get disabled() { return this.attributi.has('disabled'); }
    get hidden() { return this.attributi.has('hidden'); }
    set hidden(v) { if (v) this.attributi.set('hidden', ''); else this.attributi.delete('hidden'); }
    hasAttribute(k) { return this.attributi.has(k); }
    getAttribute(k) { return this.attributi.get(k) ?? null; }
    append(...x) { for (const e of x) { if (e instanceof Elemento) e.sopra = this; this.figli.push(e); } }
    svuota() {
      const dentro = doc.activeElement !== this && this.contains(doc.activeElement);
      for (const e of this.figli) if (e instanceof Elemento) e.sopra = null;
      this.figli = [];
      if (dentro) doc.activeElement = doc.body;
    }
    remove() { if (!this.sopra) return; if (this.contains(doc.activeElement)) doc.activeElement = doc.body; this.sopra.figli = this.sopra.figli.filter(x => x !== this); this.sopra = null; }
    get textContent() { return this.figli.map(x => (x instanceof Elemento ? x.textContent : x)).join(''); }
    set textContent(v) { this.svuota(); if (v !== '') this.append(String(v)); }
    set innerHTML(html) {
      this.svuota();
      let qui = this;
      for (const [, chiusura, tag, attributi, testo] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*>|([^<]+)/gi)) {
        if (testo !== undefined) { qui.append(leggi(testo)); continue; }
        if (chiusura) { if (qui.tag !== tag) throw Error(`HTML non chiuso bene: </${tag}> dentro <${qui.tag}>`); qui = qui.sopra; continue; }
        const e = new Elemento(tag);
        for (const [, k, , v] of attributi.matchAll(/([\w-]+)(="([^"]*)")?/g)) e.attributi.set(k, leggi(v ?? ''));
        qui.append(e);
        if (!SENZA_CHIUSURA.has(tag)) qui = e;
      }
      if (qui !== this) throw Error(`HTML non chiuso bene: resta aperto <${qui.tag}>`);
    }
    contains(x) { for (let e = x; e; e = e.sopra) if (e === this) return true; return false; }
    querySelectorAll(sel) { const parti = sel.split(','), trovati = []; const giro = e => { for (const x of e.figli) if (x instanceof Elemento) { if (parti.some(p => vale(x, p))) trovati.push(x); giro(x); } }; giro(this); return trovati; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null; }
    closest(sel) { for (let e = this; e; e = e.sopra) if (sel.split(',').some(p => vale(e, p))) return e; return null; }
    focus() { if (!this.disabled && !this.hidden && this.isConnected) doc.activeElement = this; }
    addEventListener(tipo, f) { this.ascolti.push([tipo, f]); }
    // Un clic del mouse dà il fuoco al pulsante, come in Chrome; `detail` conta i clic di fila (2 = doppio clic).
    click(detail = 1) { if (this.disabled) return; this.focus(); const e = { target: this, detail }; for (let x = this; x; x = x.sopra) for (const [tipo, f] of x.ascolti) if (tipo === 'click') f(e); }
    close() { this.chiuso = true; }
  }
  doc.body = new Elemento('body');
  doc.activeElement = doc.body;
  doc.crea = tag => new Elemento(tag);
  return doc;
}
