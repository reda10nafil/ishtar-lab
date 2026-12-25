import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { updateStoresWorkflow } from "@medusajs/medusa/core-flows"
import { valida, invalido } from "../../../utili"
import { inFila } from "../../carte-regalo/comune"
import { creaProdotto, SalvataggioAMeta } from "../../catalogo/comune/creazione"
import { leggiOfferte } from "../../catalogo/comune/offerte"
import { vedeMargini } from "../../catalogo/comune/permessi"
import { aggiornaProdotto, ATTESA_LUCCHETTO, CAMPI_PRODOTTO, confermaImporti, ConflittoModifica, nomiConferme, RifiutoScorte, schedaAttuale } from "./aggiornamento"
import { controllaAperto, registraRiga } from "../lotti/lib"
import { ridotta, valoriAggiornamento } from "../lotti/regole"
import { MODELLI } from "./modelli"
import { DA_VERIFICARE } from "../../catalogo/comune/dimostrativi"
import { controllaCampi, stessiCampi } from "./salvataggio"
import { Body, RICARICA } from "./schema"
import { catalogoIshtar, metadatiIshtar } from "./vista"

async function context(req: AuthenticatedMedusaRequest) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const {data} = await query.graph({entity:"store",fields:["id","metadata"],pagination:{take:1}})
  const store:any = data[0]; const config = store?.metadata?.ishtar_catalog
  if(!config?.seller_id) throw invalido("Inizializzare il catalogo Ishtar Lab prima dell’uso")
  return {query,store,config}
}
export async function GET(req:AuthenticatedMedusaRequest,res:MedusaResponse) {
  const {query,config} = await context(req)
  const {data} = await query.graph({entity:"product",fields:CAMPI_PRODOTTO,pagination:{take:10000}})
  const offers = await leggiOfferte(req.scope,{seller_id:config.seller_id})
  // Solo i prodotti con un'offerta di Ishtar Lab; stato, categoria, materiale e genere dai campi nativi (li cambia anche la
  // console); il costo d'acquisto solo verso chi ha il permesso sui margini (vista.ts).
  const products = catalogoIshtar(data as any[], offers, vedeMargini(req), (config.categories??[]).map((c:any)=>c.name), await nomiConferme(req, offers))
  // Modelli di campi per categoria (CAT-02): costanti del codice, si aggiungono alla configurazione solo con un clic.
  res.json({products,fields:config.fields??[],categories:config.categories??[],modelli:MODELLI})
}
export async function POST(req:AuthenticatedMedusaRequest,res:MedusaResponse) {
  const input=valida(Body,req.body); const {config}=await context(req)
  if("fields" in input) {
    // Configurazione dei campi: si salva solo se è ancora quella da cui il pannello è partito (un'altra finestra può
    // averla cambiata), con lettura e scrittura sotto lo stesso lucchetto.
    if(!input.prima) throw invalido(RICARICA)
    if(new Set(input.fields.map(f=>f.id)).size!==input.fields.length) throw invalido("Identificatori campo duplicati")
    const salvata=await inFila(req,"ishtar-configurazione",async()=>{
      const {store,config}=await context(req)
      // Già salvata così (invio ripetuto dopo una risposta persa): niente da fare, non è un conflitto.
      if(stessiCampi(config.fields??[],input.fields)) return true
      if(!stessiCampi(config.fields??[],input.prima!)) return false
      await updateStoresWorkflow(req.scope).run({input:{selector:{id:store.id},update:{metadata:{...store.metadata,ishtar_catalog:{...config,fields:input.fields}}}}})
      return true
    },ATTESA_LUCCHETTO)
    if(!salvata){res.status(412).json({message:"Modifica non salvata: i campi personalizzati sono stati cambiati altrove.",code:"conflitto",conflitti:[]});return}
    res.json({ok:true});return
  }
  // Riga di un'importazione CSV o di una modifica in blocco: solo con il lotto aperto; l'esito (anche un rifiuto) resta nel lotto (lotti/lib.ts).
  const rif="lotto" in input?input.lotto:undefined
  const sku="modifica" in input?input.modifica.sku:"product" in input?input.product.sku:"conferma" in input?input.conferma.sku:""
  if(rif) await controllaAperto(req.scope,rif)
  const registra=async(esito:"creato"|"aggiornato"|"errore"|"conflitto",prodotto_id:string|null,valori:unknown,motivo?:string)=>{
    if(!rif) return
    try{await registraRiga(req.scope,rif.id,{riga:rif.riga,sku,esito,motivo:[rif.nota,motivo].filter(Boolean).join(" · ")||null,prodotto_id,valori},true)}
    catch(e){req.scope.resolve(ContainerRegistrationKeys.LOGGER).error(`Esito della riga ${rif.riga} non registrato: ${(e as Error).message}`)}
  }
  try {
    if("conferma" in input) {
      // Verifica di un prodotto dimostrativo: importi visti dalla persona, firmati dal server (aggiornamento.ts). In una
      // conferma in blocco (ticket 06) il lotto tiene le conferme di prima e di dopo, che l'annullamento può ritirare.
      const esito=await confermaImporti(req,config,input.conferma)
      await registra("aggiornato",input.conferma.id,{conferma:{prima:esito.prima,dopo:esito.dopo,stato:esito.stato}})
      res.json({ok:true,id:input.conferma.id,product:esito.product});return
    }
    if("modifica" in input) {
      // Modifica: solo i campi cambiati, con il valore di partenza; scorte come variazioni o conteggio (aggiornamento.ts).
      const product=await aggiornaProdotto(req,config,input.modifica)
      await registra("aggiornato",input.modifica.id,valoriAggiornamento(input.modifica,product))
      res.json({ok:true,id:input.modifica.id,product});return
    }
    const p=input.product
    // Scheda intera con un id: arriva da una finestra con il codice di prima, che riscriverebbe anche i campi cambiati altrove.
    if(p.id) throw invalido(RICARICA)
    const cat=config.categories.find((c:any)=>c.name===p.category)
    if(!cat) throw invalido("Scegliere una categoria del catalogo")
    // Un prodotto dimostrativo nuovo non ha ancora un prezzo confermato: nasce come bozza (CAT-06).
    if(p.demo&&p.status==="active") throw invalido(DA_VERIFICARE)
    // Creazione: un solo workflow (prodotto, varianti, deposito, offerta) con la scheda Ishtar già nei metadati.
    const errore=controllaCampi({campi:config.fields??[],categoria:p.category,custom:p.custom,precedente:null})
    if(errore) throw invalido(errore)
    const id=await creaProdotto(req.scope,{scheda:{titolo:p.name,descrizione:p.description,categoria_id:cat.id,foto:p.photos.map(url=>({url})),genere:p.gender,composizione:p.material,prezzo_cessione:p.cost},
      varianti:[{titolo:[p.size,p.color].filter(Boolean).join(" · ")||"Unica",sku:p.sku,quantita:p.stock}],stato:p.status==="active"?"published":"draft",aziendaId:config.seller_id,
      autore:req.auth_context.actor_id,firma:req.auth_context.actor_id,prezzoVendita:p.price,legaSubito:true,metadatiExtra:{ishtar_v1:metadatiIshtar(p),genere:p.gender}})
    if(rif){const scheda=await schedaAttuale(req,config,id);await registra("creato",id,scheda?ridotta(scheda):null)}
    res.json({ok:true,id})
  } catch(errore) {
    await registra(errore instanceof ConflittoModifica?"conflitto":"errore","modifica" in input?input.modifica.id:"conferma" in input?input.conferma.id:null,null,(errore as Error)?.message)
    if(errore instanceof ConflittoModifica){res.status(412).json({message:errore.message,code:"conflitto",conflitti:errore.conflitti});return}
    if(errore instanceof RifiutoScorte){res.status(400).json({message:errore.message,code:"scorte"});return}
    if(!(errore instanceof SalvataggioAMeta)) throw errore
    // Annullamento non riuscito: il prodotto può essere rimasto a metà. Lo si dice invece di un generico errore 500.
    req.scope.resolve(ContainerRegistrationKeys.LOGGER).error(`${errore.message}: ${String((errore.causa as Error)?.message ?? errore.causa)}`)
    res.status(500).json({message:"Salvataggio interrotto e annullamento non completato: ricaricare il catalogo e controllare il prodotto"})
  }
}
