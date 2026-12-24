// Foglio XLSX minimo (piani, ticket 05: IMP-09), senza librerie né rete: un solo foglio con l'intestazione bloccata,
// testi come stringhe in linea (mai formule) e numeri come numeri. Il file è uno ZIP senza compressione con le cinque
// parti che un foglio di calcolo richiede. Si importa solo il CSV: l'XLSX serve per leggere e condividere il catalogo.
// Verificato in verifiche/catalogo-xlsx.test.mjs.

const TABELLA_CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
export function crc32(byte){let c=0xFFFFFFFF;for(const b of byte)c=TABELLA_CRC[(c^b)&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}

/** Lettere della colonna: 0 → A, 25 → Z, 26 → AA. */
export const colonna=i=>{let s='';for(i+=1;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;};

// Nel testo di un foglio non entrano i caratteri di controllo (tranne tabulazione e a capo), e una cella tiene al massimo 32.767 caratteri.
const xml=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').slice(0,32767)
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

function foglio(intestazioni,righe,numeriche){
  const cella=(v,r,c)=>{
    const rif=`${colonna(c)}${r}`,s=String(v??'');
    if(!s)return '';
    if(r>1&&numeriche.has(c)&&/^\d+(\.\d+)?$/.test(s))return `<c r="${rif}"><v>${s}</v></c>`;
    return `<c r="${rif}" t="inlineStr"><is><t xml:space="preserve">${xml(s)}</t></is></c>`;
  };
  const righeXml=[intestazioni,...righe].map((riga,i)=>`<row r="${i+1}">${riga.map((v,c)=>cella(v,i+1,c)).join('')}</row>`).join('');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    +'<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    +`<sheetData>${righeXml}</sheetData></worksheet>`;
}

const PARTI=nomeFoglio=>({
  '[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
  '_rels/.rels':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
  'xl/workbook.xml':`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xml(nomeFoglio.replace(/[\\/?*[\]:]/g,' ').slice(0,31))}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  'xl/_rels/workbook.xml.rels':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
});

/** ZIP senza compressione (metodo 0), nomi in UTF-8. */
export function zip(file,quando=new Date()){
  const d=new Date(quando),ora=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),giorno=((Math.max(d.getFullYear(),1980)-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
  const enc=new TextEncoder(),locali=[],centrali=[];let posizione=0;
  for(const [nome,contenuto] of Object.entries(file)){
    const n=enc.encode(nome),dati=typeof contenuto==='string'?enc.encode(contenuto):contenuto,crc=crc32(dati);
    const comune=v=>{v.setUint16(0,20,true);v.setUint16(2,0x0800,true);v.setUint16(4,0,true);v.setUint16(6,ora,true);v.setUint16(8,giorno,true);v.setUint32(10,crc,true);v.setUint32(14,dati.length,true);v.setUint32(18,dati.length,true);v.setUint16(22,n.length,true);v.setUint16(24,0,true);};
    const locale=new Uint8Array(30+n.length),vl=new DataView(locale.buffer);vl.setUint32(0,0x04034b50,true);comune(new DataView(locale.buffer,4));locale.set(n,30);
    const centrale=new Uint8Array(46+n.length),vc=new DataView(centrale.buffer);vc.setUint32(0,0x02014b50,true);vc.setUint16(4,20,true);comune(new DataView(centrale.buffer,6));
    vc.setUint16(32,0,true);vc.setUint16(34,0,true);vc.setUint16(36,0,true);vc.setUint32(38,0,true);vc.setUint32(42,posizione,true);centrale.set(n,46);
    locali.push(locale,dati);centrali.push(centrale);posizione+=locale.length+dati.length;
  }
  const dimensione=centrali.reduce((s,c)=>s+c.length,0),fine=new Uint8Array(22),vf=new DataView(fine.buffer);
  vf.setUint32(0,0x06054b50,true);vf.setUint16(8,centrali.length,true);vf.setUint16(10,centrali.length,true);vf.setUint32(12,dimensione,true);vf.setUint32(16,posizione,true);
  const tutto=new Uint8Array(posizione+dimensione+22);let i=0;for(const p of [...locali,...centrali,fine]){tutto.set(p,i);i+=p.length;}
  return tutto;
}

/** XLSX di una tabella: `numeriche` sono gli indici delle colonne da scrivere come numeri. */
export function xlsx({intestazioni,righe,numeriche=[]},{nomeFoglio='Foglio1',quando=new Date()}={}){
  return zip({...PARTI(nomeFoglio),'xl/worksheets/sheet1.xml':foglio(intestazioni,righe,new Set(numeriche))},quando);
}
