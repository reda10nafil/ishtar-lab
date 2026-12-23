import type { Avviso } from "../fonti"

export type ConversazioneDaLeggere = {
  id: string
  canale: string
  ultimo_estratto: string
  non_letti: number
  ultimo_messaggio_il: Date | string
  identita?: { nome: string | null; recapito: string | null } | null
}

/** Chi ha scritto: il nome, altrimenti il recapito; la chat del sito può non avere né l'uno né l'altro. */
const mittente = (c: ConversazioneDaLeggere) => c.identita?.nome?.trim() || c.identita?.recapito?.trim() || "a site visitor"

/**
 * Una conversazione con messaggi non letti. L'ora dell'ultimo messaggio sta nella chiave: un messaggio nuovo riporta
 * l'avviso fra quelli da leggere anche se il precedente era già stato segnato come letto.
 */
export const chatInAvviso = (c: ConversazioneDaLeggere): Avviso => ({
  chiave: `chat:${c.id}:${new Date(c.ultimo_messaggio_il).getTime()}`,
  titolo: c.non_letti === 1 ? `New message from ${mittente(c)}` : `${c.non_letti} new messages from ${mittente(c)}`,
  dettaglio: c.ultimo_estratto || null,
  a: `/conversazioni/${c.id}`,
  quando: new Date(c.ultimo_messaggio_il).toISOString(),
  gravita: "attesa",
})
