// Registro del server (OPS-05, ticket 07): cosa fare quando una voce dice che un'azione non è riuscita. Il codice è quello
// che il server ha registrato per la richiesta (`esito` della rotta admin/registro); le frasi sono per chi usa il pannello.
// Nessun DOM: la riga si disegna in moduli/attivita.js (Dashboard e Impostazioni › Dati).
import { t } from '../lingua/lingua.mjs';

const RIMEDI = {
  accesso: t('Accesso non valido: ricarica il pannello e riprova; se si ripete, rientra con il tuo account.'),
  permesso: t('Permesso mancante: chiedi a chi gestisce il team di dartelo in Impostazioni › Team.'),
  sparito: t('L’oggetto non c’è più (eliminato o mai creato): ricarica la pagina prima di riprovare.'),
  conflitto: t('Qualcuno l’ha cambiato nello stesso momento: ricarica la pagina, controlla i valori e rifai la modifica.'),
  dati: t('Il server non ha accettato i dati: controlla i campi (formato e valori obbligatori) e riprova.'),
  grande: t('File o richiesta troppo grandi: usa un file più piccolo o dividi il lavoro in più volte.'),
  troppe: t('Troppe richieste in poco tempo: aspetta un minuto e riprova.'),
  server: t('Errore del server dei dati: riprova tra poco; se si ripete, guarda lo stato dei servizi in Aiuto.'),
  altro: t('Richiesta rifiutata dal server: riprova; se si ripete, scrivi all’assistenza con l’ora di questa voce.'),
};

/** Il rimedio per un'azione registrata con questo codice HTTP; '' se è riuscita o se il codice manca. */
export function rimedioDi(esito) {
  const e = Number(esito);
  if (!Number.isInteger(e) || e < 400) return '';
  if (e === 401) return RIMEDI.accesso;
  if (e === 403) return RIMEDI.permesso;
  if (e === 404 || e === 410) return RIMEDI.sparito;
  if (e === 409 || e === 412) return RIMEDI.conflitto;
  if (e === 400 || e === 422) return RIMEDI.dati;
  if (e === 413) return RIMEDI.grande;
  if (e === 429) return RIMEDI.troppe;
  return e >= 500 ? RIMEDI.server : RIMEDI.altro;
}

/** Testo principale di una voce del server: l'azione e, se c'è, l'oggetto toccato (numero, SKU, codice o nome). */
export const cosaConRiferimento = (cosa, riferimento) => (riferimento ? `${cosa} · ${riferimento}` : cosa);
