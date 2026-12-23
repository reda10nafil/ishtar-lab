# Prova dal vivo per il ponte: codice con minimo e campagna in bozza con offerta; crea e toglie solo i propri record.
import json, urllib.request, urllib.error
B='http://127.0.0.1:4273/api/m/'
def f(via, metodo='GET', corpo=None):
    r=urllib.request.Request(B+via, method=metodo, data=None if corpo is None else json.dumps(corpo).encode(), headers={'X-Ishtar-Local':'1','Content-Type':'application/json','Origin':'http://127.0.0.1:4273'})
    try:
        with urllib.request.urlopen(r, timeout=20) as x: return x.status, json.loads(x.read() or b'{}')
    except urllib.error.HTTPError as e: return e.code, e.read().decode()[:200]
s,d=f('sconti/codici','POST',{'codice':'PONTET19','descrizione':'Prova ponte','tipo':'percentuale','valore':12.5,'minimo':29.9,'limite_usi':None,'inizio':None,'fine':None,'attivo':False}); print('crea codice',s)
c=d['codice']; print({k:c[k] for k in('codice','valore','minimo','descrizione','stato')})
s,d=f('sconti/codici/'+c['id'],'POST',{'codice':'PONTET19','tipo':'percentuale','valore':12.5,'minimo':None,'descrizione':'Altra'}); print('togli minimo',s, d if s!=200 else (d['codice']['minimo'],d['codice']['descrizione']))
s,d=f('marketing/campagne','POST',{'nome':'Prova ponte T19','oggetto':'Prova','testo':'Prova','pubblico':'tutti','codice':'PONTET19','budget_centesimi':4550,'fine_il':'2027-01-09T22:59:59.000Z'}); print('crea campagna',s, d if s>=300 else [d['campagna'][k] for k in('stato','codice','budget_centesimi','fine_il')])
if s<300:
    i=d['campagna']['id']
    s,d=f(f'marketing/campagne/{i}/offerta','POST',{'budget_centesimi':None,'fine_il':'2027-01-05T10:00:00.000Z'}); print('offerta',s, d if s!=200 else [d['campagna'][k] for k in('stato','codice','budget_centesimi','fine_il')])
    s,d=f(f'marketing/campagne/{i}/duplica','POST',{}); print('duplica',s, d if s>=300 else [d['campagna'][k] for k in('stato','codice','budget_centesimi','fine_il')])
    if s<300: print('elimina copia', f('marketing/campagne/'+d['campagna']['id'],'DELETE')[0])
    print('elimina campagna', f('marketing/campagne/'+i,'DELETE')[0])
print('elimina codice',f('sconti/codici/'+c['id'],'DELETE')[0])
print('restano', len(f('sconti/codici')[1]['codici']), len(f('marketing/campagne')[1]['campagne']))
