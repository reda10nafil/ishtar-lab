import https from 'node:https'
import { lookup } from 'node:dns/promises'
import type { LookupAddress } from 'node:dns'
import { isIP, type LookupFunction } from 'node:net'
import ipaddr from 'ipaddr.js'

export function indirizzoPubblico(address: string): boolean {
  try {
    const parsed=ipaddr.process(address)
    if(parsed.range()!=='unicast')return false
    if(parsed.kind()==='ipv6'){
      const v6=parsed as ipaddr.IPv6
      return v6.match(ipaddr.IPv6.parseCIDR('2000::/3')) && !v6.match(ipaddr.IPv6.parseCIDR('3fff::/20'))
    }
    return true
  } catch { return false }
}

export type Risolvi = (hostname: string) => Promise<LookupAddress[]>
/** Il controllo avviene nel lookup della connessione: nessuna seconda risoluzione DNS. */
export function lookupPubblico(resolve: Risolvi = host => lookup(host, {all:true,verbatim:true})): LookupFunction {
  return ((hostname: string, options: {all?: boolean; family?: number}, callback: (...args: any[]) => void) => {
    resolve(hostname).then(addresses => {
      if (!addresses.length || addresses.some(a => !indirizzoPubblico(a.address))) throw new Error('Destination is not public')
      const allowed = options?.family ? addresses.filter(a => a.family === options.family) : addresses
      if (!allowed.length) throw new Error('No public address for requested family')
      if (options?.all) callback(null, allowed)
      else callback(null, allowed[0].address, allowed[0].family)
    }).catch(error => callback(error))
  }) as LookupFunction
}

/**
 * Opzioni di una richiesta verso un sito pubblico scelto dall'utente (WooCommerce, API personalizzata).
 * - `parametri`: aggiunti dal codice all'indirizzo, che di suo non deve avere query (né credenziali né frammento).
 * - `corpo`: solo con POST (per esempio la richiesta di un token OAuth client credentials).
 * - `limite`: byte massimi della risposta, 1 MB se non indicato, mai oltre 8 MB.
 */
export type RichiestaPubblica = {
  metodo?: 'GET' | 'POST'
  headers?: Record<string, string>
  parametri?: Record<string, string | number>
  corpo?: string
  limite?: number
}

/** Chiamata verso un sito pubblico: nei test si inietta una funzione finta con la stessa forma. */
export type Lettore = (indirizzo: string, opzioni?: RichiestaPubblica) => Promise<Response>

const LIMITE_PREDEFINITO = 1024 * 1024
const LIMITE_MASSIMO = 8 * 1024 * 1024
/** Le sole intestazioni di risposta che servono alla paginazione: le altre non escono. */
const INTESTAZIONI_RISPOSTA = ['content-type', 'link', 'x-wp-total', 'x-wp-totalpages']

/**
 * Richiesta HTTPS verso un sito pubblico: TLS predefinito, IP verificato nel lookup della connessione, nessun redirect
 * né socket condiviso, risposta limitata. È l'unica via con cui il backend contatta un indirizzo scelto dall'utente.
 */
export function richiestaHttpsPubblica(address: string, opzioni: RichiestaPubblica = {}): Promise<Response> {
  return new Promise((resolve,reject) => {
    let url: URL
    try { url = new URL(address) } catch { reject(new Error('Invalid public HTTPS destination')); return }
    const host = url.hostname.replace(/^\[|\]$/g,'')
    if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||(isIP(host)&&!indirizzoPubblico(host))) {
      reject(new Error('Invalid public HTTPS destination')); return
    }
    const metodo = opzioni.metodo ?? 'GET'
    if (metodo !== 'GET' && metodo !== 'POST') { reject(new Error('Method not allowed')); return }
    if (opzioni.corpo !== undefined && metodo !== 'POST') { reject(new Error('Body only with POST')); return }
    for (const [chiave, valore] of Object.entries(opzioni.parametri ?? {})) url.searchParams.set(chiave, String(valore))
    const limite = Math.min(Math.max(1, opzioni.limite ?? LIMITE_PREDEFINITO), LIMITE_MASSIMO)
    const headers = { ...(opzioni.headers ?? {}) }
    if (opzioni.corpo !== undefined) headers['content-length'] = String(Buffer.byteLength(opzioni.corpo))
    const req = https.request(url,{method:metodo,headers,agent:false,lookup:lookupPubblico(),signal:AbortSignal.timeout(15_000)},res=>{
      const status=res.statusCode??502
      if(status<200||status>599){res.destroy();reject(new Error('Invalid HTTP status'));return}
      if(status>=300&&status<400){res.destroy();reject(new Error('Redirect refused'));return}
      const chunks:Buffer[]=[];let size=0;let interrotta=false
      res.on('data',(chunk:Buffer)=>{
        if(interrotta)return
        size+=chunk.length
        if(size>limite){interrotta=true;res.destroy();req.destroy();reject(new Error('Response too large'))}
        else chunks.push(chunk)
      })
      res.on('error',reject)
      res.on('end',()=>{
        if(interrotta)return
        try{
          const intestazioni = new Headers()
          for (const nome of INTESTAZIONI_RISPOSTA) {
            const valore = res.headers?.[nome]
            if (typeof valore === 'string') intestazioni.set(nome, valore)
          }
          resolve(new Response([204,205].includes(status)?null:Buffer.concat(chunks).toString('utf8'),{status,headers:intestazioni}))
        }catch(error){reject(error)}
      })
    })
    req.on('error',reject)
    if (opzioni.corpo !== undefined) req.write(opzioni.corpo)
    req.end()
  })
}

/** Lettura GET come prima: prova di collegamento WooCommerce e API personalizzata. */
export function leggiHttpsPubblico(address: string, headers?: Record<string,string>): Promise<Response> {
  return richiestaHttpsPubblica(address, { headers })
}
