// Testi dell'area «comuni» (lingue, fase 2). Formato in lingua/LEGGIMI.md:
// EN: frase italiana (chiave di t()) → inglese. IT: frase inglese (chiave di tr()) → italiano.
// REGOLE: [espressione ancorata senza flag g, sostituzione] per frasi inglesi con numeri o nomi dentro.
export const EN = {
  'Lingua: {lingua}. Passa a {altra}': 'Language: {lingua}. Switch to {altra}',
  'Lingua': 'Language',
  'Italiano o inglese, su questo dispositivo': 'Italian or English, on this device',
  // Credito della licenza in fondo al menu (branding-ui.mjs): stesso contenuto nelle due lingue.
  'Reda Zahloul · Licenza': 'Reda Zahloul · Licence',
  "Ishtar Lab — contributi di Reda Zahloul, licenza d'uso": 'Ishtar Lab — contributions by Reda Zahloul, licence of use',
  'Licenza Ishtar Lab e titolare Reda Zahloul': 'Ishtar Lab licence and owner Reda Zahloul',
};

export const IT = {
  'Skip to content': 'Vai al contenuto',
  // Chiavi con contesto (data-il-chiave nei bundle, vedi tools/bundle-fase2.mjs).
  'New (button)': 'Nuovo',
  // Valori che il pannello scrive da solo (VALORI_DI_SISTEMA in strato.js).
  'Notes to come': 'Note in arrivo',
  'Created just now': 'Creato adesso',
};

// Riassunto dei grafici per i lettori di schermo (aria-label composto dal grafico: «Titolo: voce valore, voce valore»).
// Il titolo arriva già tradotto; qui si traducono le voci (canali, fonti), i valori restano come sono.
const VALORE = String.raw`(?:€\s?[\d.,]+|[\d.,]+\s?€|[\d.,]+%)`;
const RIASSUNTO = new RegExp(String.raw`^([^:,]{2,40}): ((?:[^,:]+ ${VALORE})(?:, [^,:]+ ${VALORE})*)$`);

export const REGOLE = [
];

// Valgono dopo le REGOLE di tutte le aree (lingua.mjs), così non scavalcano frasi più precise.
export const REGOLE_ULTIME = [
  [RIASSUNTO, (m, tr) => `${tr(m[1])}: ${m[2].split(', ').map(pezzo => {
    const v = pezzo.match(new RegExp(String.raw`^(.+) (${VALORE})$`));
    return v ? `${tr(v[1])} ${v[2]}` : pezzo;
  }).join(', ')}`],
];
