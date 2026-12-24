// Conversione di una riga CSV in prodotto, senza DOM né rete: usata dall'adattatore e verificata in verifiche/importa.test.mjs.
// Per uno SKU già presente si parte dal prodotto esistente e cambiano solo le celle piene delle colonne associate:
// stato, foto, campi personalizzati e valori assenti dal file restano quelli salvati, senza essere riconvertiti.
import {numberCSV} from './csv.mjs';
import {t} from '../lingua/lingua.mjs';
import {dalServer} from '../lingua/server.mjs';
import {controllaValore} from './campi.mjs';

export const normalizza=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()
  .replace(/\([^)]*\)/g,' ').replace(/[^a-z0-9/]+/g,' ').trim();
const ALIAS={sku:'sku','codice articolo':'sku',nome:'name','nome prodotto':'name',name:'name',titolo:'name',title:'name',
  descrizione:'description',description:'description','prezzo vendita':'price',prezzo:'price',price:'price',
  'costo acquisto':'cost',costo:'cost',cost:'cost','prezzo acquisto':'cost','prezzo d acquisto':'cost','costo d acquisto':'cost',
  'costo unitario':'cost','prezzo fornitore':'cost','costo fornitore':'cost','purchase price':'cost','unit cost':'cost','quantita stock':'stock','quantita disponibile':'stock',quantita:'stock',
  stock:'stock',scorte:'stock',giacenza:'stock',categoria:'category',category:'category','taglia/variante':'size',taglia:'size',
  size:'size',genere:'gender',destinazione:'gender',gender:'gender',colore:'color',color:'color',materiale:'material',
  material:'material',composizione:'material','link foto':'photos',foto:'photos',immagine:'photos',immagini:'photos',
  images:'photos','tipo dati':'demo','dati dimostrativi':'demo','demo data':'demo',stato:'skip',status:'skip','campi fittizi':'custom','codice a barre':'custom',
  // Colonne dell'esportazione del catalogo (IMP-09) che non si importano: le varianti in più si cambiano dalla console.
  'variante di':'skip','variant of':'skip'};
export const DESTINAZIONI={skip:t('Non importare'),sku:'SKU',name:t('Nome'),description:t('Descrizione'),category:t('Categoria'),gender:t('Uomo / Donna / Unisex'),
  size:t('Taglia'),color:t('Colore'),material:t('Materiale'),price:t('Prezzo (€)'),cost:t('Costo (€)'),stock:t('Quantità'),photos:t('Foto (URL)'),
  demo:t('Dati dimostrativi'),status:t('Stato (bozza / attivo / archiviato)'),custom:t('Crea campo personalizzato')};
export const destinazione=intestazione=>ALIAS[normalizza(intestazione)]||'custom';
/** Campo personalizzato di una colonna «custom»: il primo con quell'etichetta, o con quell'id. Lo usa anche l'esportazione. */
export const campoDaIntestazione=(intestazione,campi)=>campi.find(f=>normalizza(f.label)===normalizza(intestazione)||f.id===normalizza(intestazione).replace(/ /g,'_'))||null;

// Una cella piena che dopo la pulizia resta vuota («-», «—», «?») è un errore da mostrare in anteprima, non un valore assente.
const vuotaDopoPulizia=(v,n)=>!n&&String(v??'').trim()!=='';
const SI=['demo','dimostrativo','dimostrativi','si','true','vero','1','yes','x'],NO=['no','false','falso','0','reale'];
export function valoreDemo(v){
  const n=normalizza(v);
  if(!n){if(vuotaDopoPulizia(v,n))throw Error(t('Dati dimostrativi: valore non riconosciuto «{valore}» (usare DEMO/sì oppure no)',{valore:v}));return null;}
  if(SI.includes(n))return true;if(NO.includes(n))return false;
  throw Error(t('Dati dimostrativi: valore non riconosciuto «{valore}» (usare DEMO/sì oppure no)',{valore:v}));
}
const STATI={attivo:'active',attiva:'active',pubblicato:'active',pubblicata:'active',active:'active',published:'active',
  bozza:'draft',draft:'draft',archiviato:'archived',archiviata:'archived',archived:'archived'};
export function valoreStato(v){
  const n=normalizza(v);
  if(!n){if(vuotaDopoPulizia(v,n))throw Error(t('Stato non riconosciuto «{valore}» (usare bozza, attivo o archiviato)',{valore:v}));return null;}
  if(STATI[n])return STATI[n];
  throw Error(t('Stato non riconosciuto «{valore}» (usare bozza, attivo o archiviato)',{valore:v}));
}
const GENERI={uomo:'Uomo',donna:'Donna',unisex:'Unisex'};
function valoreGenere(v){const g=GENERI[normalizza(v)];if(!g)throw Error(t('Genere «{valore}» non riconosciuto: usare Uomo, Donna o Unisex',{valore:v}));return g;}
function valoreData(v,etichetta){
  const s=String(v).trim();let m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s),a,me,g;
  if(m)[a,me,g]=[+m[1],+m[2],+m[3]];else if((m=/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s)))[g,me,a]=[+m[1],+m[2],+m[3]];
  const d=a?new Date(Date.UTC(a,me-1,g)):null;
  if(!d||d.getUTCFullYear()!==a||d.getUTCMonth()!==me-1||d.getUTCDate()!==g)throw Error(t('{campo}: data non valida «{valore}» (usare gg/mm/aaaa)',{campo:etichetta,valore:v}));
  return `${a}-${String(me).padStart(2,'0')}-${String(g).padStart(2,'0')}`;
}

// Convenzione numerica di una colonna dedotta da tutte le sue celle: 'punto' se qualche valore usa il punto decimale
// (89.9, 145.00, 1,234.50), 'virgola' se qualche valore usa la virgola decimale (12,50, 1.234,50), null se non ci sono indizi.
export function convenzioneColonna(celle){
  let punto=false,virgola=false;
  for(const c of celle){
    const s=String(c??'').replace(/[€\s +]/g,'');if(!s)continue;
    if(/,\d{3}\.\d+$/.test(s)||(!s.includes(',')&&/\.(\d{1,2}|\d{4,})$/.test(s)))punto=true;
    if(/\.\d{3},\d+$/.test(s)||(!s.includes('.')&&/,(\d{1,2}|\d{4,})$/.test(s)))virgola=true;
  }
  return punto===virgola?null:punto?'punto':'virgola';
}
// Valori che senza convenzione di colonna potrebbero essere sia migliaia sia decimali (1.200, 1,000): da segnalare.
export const ambigui=celle=>celle.map(c=>String(c??'').trim()).filter(s=>/^\d{1,3}[.,]\d{3}$/.test(s));

// «Non disponibile» scritto in una cella numerica non è né zero né vuoto (IMP-04): un prodotto già presente tiene il valore
// salvato e la riga lo segnala in `note`; un prodotto nuovo chiede il valore nel file. Lo stesso per una cella vuota di una
// colonna associata: per un prodotto nuovo non diventa 0 da sola. Solo una colonna assente lascia lo 0 iniziale.
const ND=new Set(['n/d','nd','n d','n/a','na','n a','non disponibile','not available']);
export const nonDisponibile=v=>ND.has(normalizza(v));
export const NUMERICI=['price','cost','stock'];
export const segnaposto=url=>String(url).includes('segnaposto-prodotto');
const presente=v=>v!==undefined&&v!==null&&v!=='';
const NUOVO={name:'',sku:'',description:'',category:'',gender:'Unisex',size:'',color:'',material:'',price:0,cost:0,stock:0,photos:[],custom:{},demo:false};

export function prodottoDaRiga(riga,{mappatura,campi=[],categorie=[],campiExtra={},esistente=null,convenzioni={},note=null}){
  const p=esistente?structuredClone(esistente):structuredClone(NUOVO);
  p.custom={...(p.custom||{})};p.photos=[...(p.photos||[])];
  const dallaRiga=new Map(),scritti=new Set(),nd=new Set();
  riga.forEach((cella,j)=>{
    const v=String(cella??'').trim();const chiave=mappatura[j];
    if(!v||!chiave||chiave==='skip')return;
    if(chiave==='custom'){const id=campiExtra[j];if(id){p.custom[id]=v;dallaRiga.set(id,j);}return;}
    if(NUMERICI.includes(chiave)){if(nonDisponibile(v)){nd.add(chiave);return;}p[chiave]=numberCSV(v,convenzioni[j]??null);scritti.add(chiave);return;}
    if(chiave==='demo'){p.demo=valoreDemo(v);return;}
    if(chiave==='status'){p.status=valoreStato(v);return;}
    if(chiave==='gender'){p.gender=valoreGenere(v);return;}
    if(chiave==='photos'){
      // L'URL del file diventa la copertina; più URL nella stessa cella separati da spazi o «|». Il segnaposto non
      // sostituisce foto vere; le foto già salvate restano dopo quelle nuove.
      const nuove=v.split(/[\s|]+/).filter(Boolean).filter(u=>!p.photos.includes(u));
      const vere=p.photos.filter(u=>!segnaposto(u));
      const daAggiungere=vere.length?nuove.filter(u=>!segnaposto(u)):nuove;
      if(daAggiungere.length)p.photos=vere.length?[...daAggiungere,...p.photos]:daAggiungere;
      if(p.photos.length>30)throw Error(t('Massimo 30 foto per prodotto'));
      return;
    }
    p[chiave]=v;
  });
  if(!p.name||!p.sku)throw Error(t('Nome e SKU obbligatori'));
  if(p.sku.length>80||/^https?:/.test(p.sku))throw Error(t('SKU non valido: usare il CSV demo normalizzato'));
  for(const k of NUMERICI){
    if(nd.has(k))note?.push({campo:k,stato:'nd'});
    if(esistente||!mappatura.includes(k)||scritti.has(k))continue;
    const campo={price:t('Prezzo'),cost:t('Costo'),stock:t('Quantità')}[k];
    throw Error(nd.has(k)?t('{campo} «non disponibile» per un prodotto nuovo: indicarlo nel file (0 se è zero)',{campo}):t('{campo} vuoto per un prodotto nuovo: indicarlo nel file (0 se è zero)',{campo}));
  }
  const categoria=categorie.find(c=>c.name.toLowerCase()===String(p.category).toLowerCase());
  if(!categoria)throw Error(t('Categoria non riconosciuta'));p.category=categoria.name;
  if(!Number.isInteger(p.stock))throw Error(t('La quantità deve essere intera'));
  for(const f of campi){
    if(f.category&&f.category!==p.category)continue;
    if(dallaRiga.has(f.id)&&f.type==='number'&&nonDisponibile(p.custom[f.id])){
      if(esistente?.custom&&f.id in esistente.custom)p.custom[f.id]=esistente.custom[f.id];else delete p.custom[f.id];
      dallaRiga.delete(f.id);note?.push({campo:f.id,etichetta:f.label,stato:'nd'});
    }
    // Si convertono solo i valori arrivati da questa riga: quelli già salvati, anche vuoti, restano com'erano.
    if(dallaRiga.has(f.id)){
      const v=p.custom[f.id];
      if(f.type==='number')p.custom[f.id]=numberCSV(v,convenzioni[dallaRiga.get(f.id)]??null);
      else if(f.type==='boolean'){const n=normalizza(v);if(SI.includes(n))p.custom[f.id]=true;else if(NO.includes(n))p.custom[f.id]=false;else throw Error(t('{campo}: usare sì o no («{valore}»)',{campo:f.label,valore:v}));}
      else if(f.type==='select'){const o=(f.options||[]).find(o=>normalizza(o)===normalizza(v));if(!o)throw Error(t('{campo}: valore non valido «{valore}»',{campo:f.label,valore:v}));p.custom[f.id]=o;}
      else if(f.type==='date')p.custom[f.id]=valoreData(v,f.label);
      // Gli stessi controlli del server (limiti dei numeri, colore #rrggbb, composizione al 100%), per i valori nuovi o cambiati.
      const nuovo=p.custom[f.id];
      if(presente(nuovo)&&JSON.stringify(nuovo)!==JSON.stringify(esistente?.custom?.[f.id])){const problema=controllaValore(f,nuovo);if(problema)throw Error(dalServer(problema));}
    }
    // Obbligatorio per i prodotti nuovi e per chi entra nella categoria del campo: un campo aggiunto dopo non blocca
    // l'aggiornamento degli altri valori di un prodotto che ancora non lo ha (il CSV non svuota mai un valore salvato).
    if(f.required&&!presente(p.custom[f.id])&&(!esistente||(f.category&&p.category!==esistente.category)))throw Error(t('Campo richiesto: {campo}',{campo:f.label}));
  }
  if(esistente)p.id=esistente.id;
  return p;
}

const CONFRONTATI=['name','description','category','gender','size','color','material','price','cost','stock','status','demo','photos','custom'];
export const campiCambiati=(prima,dopo)=>CONFRONTATI.filter(k=>JSON.stringify(prima?.[k]??null)!==JSON.stringify(dopo?.[k]??null));
