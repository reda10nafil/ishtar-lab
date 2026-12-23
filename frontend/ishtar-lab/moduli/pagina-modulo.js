// Aiuto comune alle pagine vere aggiunte al pannello (Finances, Invoices): una pagina React sottile del kit (Testata,
// Schede) con dentro una sezione costruita dal suo modulo (finanza.js, fatture.js).
//
// Il pannello importa le pagine all'avvio, prima che moduli.js crei window.IshtarModuli: la sezione si monta quando il
// modulo si è registrato in IshtarModuli.pagine[nome] con { monta(vista) → elemento, ridisegna(), smonta() }.
// Ridisegno: a ogni cambio dello stato del pannello (ishtar:legacy-change) e a ogni giro di React; il modulo confronta
// l'HTML e non tocca nulla se è uguale.
import { nn as modulo, tn as gsap, Kt as menoMovimento } from '../assets/kit-BLRx7j0_.js';

const React = modulo();
const { useEffect, useLayoutEffect, useRef, useState } = React;

const controllo = nome => window.IshtarModuli?.pagine?.[nome] ?? null;

// Vero quando il modulo si è registrato: serve anche ai pulsanti della testata (spenti fino ad allora).
export function usaPronto(nome) {
  const [pronto, setPronto] = useState(() => Boolean(controllo(nome)));
  useEffect(() => {
    if (pronto) return undefined;
    const t = setInterval(() => { if (controllo(nome)) { clearInterval(t); setPronto(true); } }, 40);
    return () => clearInterval(t);
  }, [pronto, nome]);
  return pronto;
}

/** Azione di un modulo registrato (per esempio il pulsante «Registra spesa» della testata). */
export const azioneModulo = (nome, metodo, ...argomenti) => controllo(nome)?.[metodo]?.(...argomenti);

export function usaSezione(nome, vista) {
  const ref = useRef(null);
  const attiva = useRef(null);
  const pronto = usaPronto(nome);

  useLayoutEffect(() => {
    const c = controllo(nome);
    const contenitore = ref.current;
    if (!pronto || !c || !contenitore) return undefined;
    const sezione = c.monta(vista);
    contenitore.replaceChildren(sezione);
    attiva.current = c;
    c.ridisegna();
    if (!menoMovimento()) gsap.from(sezione, { opacity: 0, y: 8, scale: 0.985, duration: 0.5, ease: 'expo.out', clearProps: 'opacity,transform' });
    let timer = 0;
    const pianifica = () => { clearTimeout(timer); timer = setTimeout(() => c.ridisegna(), 30); };
    window.addEventListener('ishtar:legacy-change', pianifica);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('ishtar:legacy-change', pianifica);
      gsap.killTweensOf(sezione);
      attiva.current = null;
      c.smonta();
      sezione.remove();
    };
  }, [pronto, nome, vista]);

  // Ogni giro di React (stato del pannello cambiato): ridisegno, che non fa nulla se l'HTML è lo stesso.
  useEffect(() => { attiva.current?.ridisegna(); });

  return ref;
}
