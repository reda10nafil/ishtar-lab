import { createHash, randomInt } from "node:crypto"
import { writeFileSync } from "node:fs"
import { deflateSync } from "node:zlib"
import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { GET as leggiCatalogo, POST as salva } from "../api/admin/ishtar/catalogo/route"
import { POST as carica } from "../api/admin/ishtar/foto/route"
import { GET as orfane, POST as togli } from "../api/admin/ishtar/foto/orfane/route"
import { servizio } from "../api/admin/ishtar/lotti/lib"
import { DB_PROVA } from "./prova-resi"

/**
 * Prova dal vivo delle foto dei prodotti (piani, ticket 05: IMP-06 e la parte «originali intatti» di IMP-05): un file per
 * richiesta controllato dal server, byte salvati identici, nessun doppione, foto senza prodotto proposte solo dopo la
 * grazia, mai i file fuori dal registro né quelli usati altrove, ricontrollo al momento della pulizia. Gira SOLO sulla
 * copia: `node backend/infra/prova-resi.mjs foto`. L'archivio invece è quello vero: ogni file creato qui si toglie alla
 * fine, e i prefissi dei nomi vanno nel file d'uscita perché il lancio li tolga anche se la prova si interrompe.
 */
function png(larghezza: number, altezza: number, grigio: number) {
  const crc = (b: Buffer) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)) } return ~c >>> 0 }
  const pezzo = (tipo: string, dati: Buffer) => { const t = Buffer.from(tipo, "latin1"), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(dati.length); c.writeUInt32BE(crc(Buffer.concat([t, dati]))); return Buffer.concat([l, t, dati, c]) }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(larghezza, 0); ihdr.writeUInt32BE(altezza, 4); ihdr[8] = 8; ihdr[9] = 0
  const righe = Buffer.alloc((larghezza + 1) * altezza, grigio); for (let y = 0; y < altezza; y++) righe[y * (larghezza + 1)] = 0
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pezzo("IHDR", ihdr), pezzo("IDAT", deflateSync(righe)), pezzo("IEND", Buffer.alloc(0))])
}

export default async function ({ container }: ExecArgs) {
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const { rows } = await pg.raw("select current_database() as nome")
  if (rows[0].nome !== DB_PROVA || !new URL(process.env.DATABASE_URL!).pathname.endsWith(`/${DB_PROVA}`)) throw Error("Questa prova gira solo sulla copia temporanea del database")

  let falliti = 0
  const controlla = (nome: string, ok: boolean, detto: unknown = "") => {
    if (!ok) falliti += 1
    console.log(`${ok ? "OK " : "NO "} ${nome}${ok ? "" : ` → ${JSON.stringify(detto)?.slice(0, 900)}`}`)
  }
  const archivio = container.resolve(Modules.FILE), creati: string[] = [], prefissi: string[] = ["prova-foto-fuori-"]
  const ricorda = () => { if (process.env.ISHTAR_PROVA_USCITA) writeFileSync(process.env.ISHTAR_PROVA_USCITA, JSON.stringify({ prefissi })) }
  const impronta = (b: Buffer) => createHash("sha256").update(b).digest("hex")
  // Grigi a caso: ogni giro ha foto nuove, che nell'archivio vero non possono esserci già.
  const foto = (l: number, a: number) => { const b = png(l, a, randomInt(1, 255)); prefissi.push(`foto-${impronta(b).slice(0, 16)}`); ricorda(); return b }

  try {
    const [utente] = await container.resolve(Modules.USER).listUsers({}, { take: 1 })
    const base = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, query: {}, params: {}, permissions: { products: "manage", inventory_items: "edit", margini: "manage" } }
    const chiama = async (rotta: (req: never, res: never) => Promise<unknown>, corpo: object = {}) => {
      const esito = { stato: 200, corpo: null as any }
      const res = { status: (n: number) => { esito.stato = n; return res }, json: (x: unknown) => { esito.corpo = x } } as unknown as MedusaResponse
      await rotta({ ...base, body: corpo } as unknown as AuthenticatedMedusaRequest as never, res as never).catch((errore: Error) => { esito.stato = 400; esito.corpo = { message: errore.message } })
      return esito
    }
    const registro = async () => (await servizio(container).listFotoCaricatas({}, { take: null })) as any[]
    const invecchia = (id: string) => pg.raw("update foto_caricata set created_at = now() - interval '2 days' where id = ?", [id])
    const leggibile = async (fileId: string) => archivio.getAsBuffer(fileId).then((b) => b, () => null)
    const quanteAll = (await registro()).length

    // Caricamento: un file, controllato, registrato; i byte nell'archivio sono quelli inviati.
    const a = foto(120, 130)
    const caricataA = await chiama(carica, { nome: "../borsa rossa.png", contenuto: a.toString("base64") })
    const fa = caricataA.corpo?.foto
    const [ra] = (await registro()).filter((r) => r.id === fa?.id); if (ra) creati.push(ra.file_id)
    controlla("foto caricata e registrata con tipo, misure, peso e impronta", caricataA.stato === 201 && fa?.tipo === "image/png" && fa.larghezza === 120 && fa.altezza === 130 && fa.peso === a.length && fa.impronta === impronta(a) && Boolean(ra), caricataA.corpo)
    const salvata = ra ? await leggibile(ra.file_id) : null
    controlla("originale intatto: l'impronta del file salvato è quella del file locale", Boolean(salvata) && impronta(salvata!) === impronta(a), salvata?.length)
    controlla("nome nell'archivio scelto dal server, senza il nome del file", Boolean(ra) && /foto-[0-9a-f]{16}/.test(ra.url) && !/borsa|\.\./.test(ra.url), ra?.url)
    const ancora = await chiama(carica, { nome: "copia.png", contenuto: a.toString("base64") })
    controlla("la stessa foto una seconda volta: nessun doppione", ancora.stato === 200 && ancora.corpo.gia === true && ancora.corpo.foto.id === fa?.id && (await registro()).length === quanteAll + 1, ancora.corpo)
    const pdf = await chiama(carica, { nome: "x.png", contenuto: Buffer.from("%PDF-1.7 finto").toString("base64") })
    const piccola = await chiama(carica, { nome: "x.png", contenuto: png(40, 40, 9).toString("base64") })
    controlla("file non immagine e foto troppo piccola rifiutati, niente registrato", pdf.stato === 400 && piccola.stato === 400 && /troppo piccola/.test(piccola.corpo.message) && (await registro()).length === quanteAll + 1, { pdf: pdf.corpo, piccola: piccola.corpo })

    // Altre foto: B usata da un prodotto, C citata nei metadati del negozio, D recente, E usata dopo l'elenco.
    const carica1 = async (l: number, h: number) => { const r = await chiama(carica, { nome: "f.png", contenuto: foto(l, h).toString("base64") }); const [x] = (await registro()).filter((y) => y.id === r.corpo?.foto?.id); if (x) creati.push(x.file_id); return x }
    const [b, c, d, e] = [await carica1(150, 150), await carica1(160, 120), await carica1(200, 100), await carica1(110, 110)]
    for (const x of [ra, b, c, e]) await invecchia(x.id)
    const elencoFresco = (await chiama(orfane)).corpo.foto.map((x: any) => x.id)
    controlla("foto appena caricata (D) mai proposta: periodo di grazia", !elencoFresco.includes(d.id), elencoFresco)
    const catalogo = (await chiama(leggiCatalogo)).corpo
    const categoria = catalogo.categories.find((k: any) => !catalogo.fields.some((f: any) => f.required && (!f.category || f.category === k.name)))?.name
    const nuovo = await chiama(salva, { product: { name: "Prova foto", sku: "PROVA-FOTO-1", description: "", category: categoria, gender: "Unisex", size: "", color: "", material: "", price: 10, cost: 5, stock: 0, photos: [b.url], demo: false, status: "draft", custom: {} } })
    await pg.raw("update store set metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object('prova_foto', ?::text)", [c.url])
    const [fuori] = await archivio.createFiles([{ filename: "prova-foto-fuori-x.png", mimeType: "image/png", content: foto(130, 130).toString("base64"), access: "public" }]); creati.push(fuori.id)
    const elenco = (await chiama(orfane)).corpo.foto.map((x: any) => x.id)
    controlla("senza prodotto e oltre la grazia: proposte A ed E", nuovo.stato === 200 && elenco.includes(ra.id) && elenco.includes(e.id), { elenco, nuovo: nuovo.corpo?.message })
    controlla("mai proposte: B usata da un prodotto, C citata altrove, file fuori dal registro", !elenco.includes(b.id) && !elenco.includes(c.id) && !(await chiama(orfane)).corpo.foto.some((x: any) => x.url === fuori.url), elenco)

    // E viene usata fra l'elenco e la pulizia: il ricontrollo la lascia.
    await chiama(salva, { product: { name: "Prova foto 2", sku: "PROVA-FOTO-2", description: "", category: categoria, gender: "Unisex", size: "", color: "", material: "", price: 10, cost: 5, stock: 0, photos: [e.url], demo: false, status: "draft", custom: {} } })
    const pulizia = await chiama(togli, { togli: [ra.id, b.id, e.id, d.id, "fcar_inesistente"] })
    const motivi = Object.fromEntries((pulizia.corpo?.lasciate ?? []).map((x: any) => [x.id, x.motivo]))
    controlla("pulizia: tolta solo A; B ed E usate, D recente, una inesistente", JSON.stringify(pulizia.corpo?.tolte) === JSON.stringify([ra.id]) && motivi[b.id] === "usata" && motivi[e.id] === "usata" && motivi[d.id] === "recente" && motivi.fcar_inesistente === "assente", pulizia.corpo)
    const [raDopo] = (await registro()).filter((r) => r.id === ra.id)
    controlla("A: file tolto dall'archivio, nel registro chi e quando", !(await leggibile(ra.file_id)) && Boolean(raDopo?.rimossa_il) && raDopo?.rimossa_da === utente.id, raDopo)
    controlla("B, C, D, E e il file fuori dal registro ancora nell'archivio", (await Promise.all([b, c, d, e].map((x) => leggibile(x.file_id)).concat(leggibile(fuori.id)))).every(Boolean))
    const ripetuta = await chiama(togli, { togli: [ra.id] })
    controlla("A una seconda volta: già tolta, niente da fare", ripetuta.corpo?.lasciate?.[0]?.motivo === "gia-tolta", ripetuta.corpo)
    const ricaricata = await chiama(carica, { nome: "a.png", contenuto: a.toString("base64") })
    const [rr] = (await registro()).filter((r) => r.id === ricaricata.corpo?.foto?.id); if (rr) creati.push(rr.file_id)
    controlla("A ricaricata dopo la pulizia: foto nuova, non l'indirizzo tolto", ricaricata.stato === 201 && ricaricata.corpo.foto.id !== ra.id && Boolean(rr && (await leggibile(rr.file_id))), ricaricata.corpo)

    // IMP-05: «Foto dal computer» abbina una foto a una scheda con la stessa modifica del pannello (aggiungiFoto in
    // catalogo/foto.mjs): le foto viste come «prima», quelle vere più la nuova come «dopo».
    await chiama(salva, { product: { name: "Prova foto 3", sku: "PROVA-FOTO-3", description: "", category: categoria, gender: "Unisex", size: "", color: "", material: "", price: 10, cost: 5, stock: 0, photos: [], demo: false, status: "draft", custom: {} } })
    const f = foto(170, 120)
    const caricataF = await chiama(carica, { nome: "PROVA-FOTO-3_fronte.png", contenuto: f.toString("base64") })
    const [fr] = (await registro()).filter((r) => r.id === caricataF.corpo?.foto?.id); if (fr) creati.push(fr.file_id)
    const p3 = (await chiama(leggiCatalogo)).corpo.products.find((p: any) => p.sku === "PROVA-FOTO-3")
    const viste: string[] = p3?.photos ?? []
    const abbinata = await chiama(salva, { modifica: { id: p3?.id, sku: "PROVA-FOTO-3", campi: { photos: { prima: [viste], dopo: [...viste.filter((u) => !u.includes("segnaposto-prodotto")), fr?.url] } }, movimenti: [] } })
    const p3dopo = (await chiama(leggiCatalogo)).corpo.products.find((p: any) => p.sku === "PROVA-FOTO-3")
    controlla("foto dal computer: abbinata alla scheda con la modifica del pannello", caricataF.stato === 201 && abbinata.stato === 200 && p3dopo?.photos?.includes(fr?.url), { caricata: caricataF.corpo, abbinata: abbinata.corpo, foto: p3dopo?.photos })
    controlla("foto abbinata: originale intatto nell'archivio", createHash("sha256").update(await archivio.getAsBuffer(fr.file_id)).digest("hex") === createHash("sha256").update(f).digest("hex"))
    await invecchia(fr.id)
    controlla("foto abbinata, anche oltre la grazia: mai proposta come senza prodotto", !(await chiama(orfane)).corpo.foto.some((x: any) => x.id === fr.id))
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta → ${(errore as Error).stack?.slice(0, 900)}`)
  } finally {
    // L'archivio è quello vero: si toglie tutto ciò che la prova ha creato.
    if (creati.length) await archivio.deleteFiles(creati).catch((e: Error) => console.log(`-- file di prova non tolti: ${e.message}`))
    console.log(`-- file di prova tolti dall'archivio: ${creati.length}`)
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli passati")
}
