// Stampa di un solo documento (fattura dal ticket 12, distinta dell'ordine dal ticket 24): una copia fuori dalle finestre,
// mostrata solo da @media print (moduli.css), tolta appena la stampa finisce.
export function stampaDocumento(html) {
  document.querySelector('.il-fat-stampa')?.remove();
  const copia = document.createElement('div');
  copia.className = 'il-fat-stampa';
  copia.innerHTML = html;
  document.body.append(copia);
  document.documentElement.classList.add('il-stampa');
  const pulisci = () => { document.documentElement.classList.remove('il-stampa'); copia.remove(); window.removeEventListener('afterprint', pulisci); };
  window.addEventListener('afterprint', pulisci);
  window.print();
}
