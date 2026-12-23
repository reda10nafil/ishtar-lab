// Catalogo inventato per il confronto delle catture (piani, ticket 02, 23/12/2026). La demo mostra i prodotti del
// database: se cambiassero loro, cambierebbero le foto di riferimento senza che nessuno abbia toccato il pannello.
// Stessa forma della risposta di GET /api/catalogo; nomi, codici e prezzi sono di fantasia e sempre uguali.
const CATEGORIE = ['Pellicce', 'Abiti', 'Parte sopra', 'Parte sotto', 'Completi', 'Borse', 'Scarpe', 'Accessori'];
const NOMI = { Pellicce: 'Giacca Neve', Abiti: 'Abito Sera', 'Parte sopra': 'Camicia Lino', 'Parte sotto': 'Pantalone Largo', Completi: 'Completo Città', Borse: 'Borsa Porto', Scarpe: 'Stivaletto Bosco', Accessori: 'Sciarpa Onda' };
const COLORI = ['Nero', 'Panna', 'Verde bosco'], MISURE = ['S', 'M', 'L'], STATI = ['active', 'active', 'draft'];
const cifre = n => String(n).padStart(2, '0');

export function catalogoFinto() {
  const products = CATEGORIE.flatMap((categoria, c) => COLORI.map((colore, i) => {
    const n = c * 3 + i + 1, price = 19.9 + n * 7.5;
    return {
      id: `prod_finto_${cifre(n)}`, category: categoria, gender: i === 1 ? 'Uomo' : 'Donna', size: MISURE[i], color: colore, material: 'Cotone',
      demo: true, custom: { fornitore: `Fornitore ${cifre(c + 1)}`, sistema_taglie: 'IT' }, status: STATI[i], name: `${NOMI[categoria]} ${colore}`,
      description: `${NOMI[categoria]} di prova, colore ${colore.toLowerCase()}`, sku: `FIN-${cifre(n)}`, photos: ['http://127.0.0.1:4273/brand/segnaposto-prodotto.svg'],
      price: Math.round(price * 100) / 100, stock: (n * 7) % 31, incoming: n % 5 === 0 ? 12 : 0, reorder: 5, stock_locked: false, cost: Math.round(price * 45) / 100,
    };
  }));
  const fields = [
    { id: 'fornitore', type: 'text', label: 'Fornitore', options: [], category: '', required: false },
    { id: 'sistema_taglie', type: 'select', label: 'Sistema taglie', options: ['EU', 'IT', 'UK', 'US'], category: '', required: false },
    { id: 'larghezza_cm', type: 'number', label: 'Larghezza (cm)', options: [], category: 'Borse', required: false },
  ];
  return { products, fields, categories: CATEGORIE.map((name, i) => ({ id: `pcat_finta_${i + 1}`, name })) };
}
