// I test della chat controllano i testi inglesi del codice (frontend/ishtar-lab/chat/). Dalla fase 2 del pannello
// (lingue) i testi passano da tr() e senza scelta salvata il pannello è in italiano: questi test lo mettono in inglese
// prima di caricare i moduli (va importato per primo; ogni file di test gira in un processo suo).
globalThis.__ilLingua = 'en';
