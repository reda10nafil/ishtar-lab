// Una finestra aperta sopra una scheda laterale del pannello (ticket 23 e 24): senza questo Esc e Tab li prende anche la
// scheda sotto, che si chiude al posto della finestra o le toglie il fuoco. Esc continua a chiudere la finestra: lo fa il
// browser, non il tasto.
export const tieniTasti = d => { d.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Tab') e.stopPropagation(); }); return d; };
