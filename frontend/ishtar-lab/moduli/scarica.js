// Scarica un testo come file, dal browser e senza passare dal server: estratto delle Finanze e verbale del conteggio.
// Anche byte (l'XLSX del catalogo), con il loro tipo.
export function scarica(testo, nome, tipo = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([testo], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
