// Scarica un testo come file, dal browser e senza passare dal server: estratto delle Finanze e verbale del conteggio.
export function scarica(testo, nome) {
  const url = URL.createObjectURL(new Blob([testo], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
