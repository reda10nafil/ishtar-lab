// Inventario dei componenti (piani, ticket 07: OPS-07): letture pure e controllo che l'inventario salvato sia in pari.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ECCEZIONI, FILE, LICENZE_IMMAGINI, RADICE, immaginiDaCompose, impronta, licenzaDaTesto, licenzaDi, licenzeDallaBuild,
  pacchettiDaLock, percorsoDaChiave, problemi, semplice,
} from '../tools/inventario-componenti.mjs';

test('lockfile di bun: virgole finali, pacchetti del progetto esclusi, pacchetti per un solo sistema', () => {
  const lock = `{ "lockfileVersion": 2, "workspaces": { "": { "name": "x", }, }, "packages": {
    "@acme/api": ["@acme/api@workspace:packages/api"],
    "zod": ["zod@4.6.6", "", {}, "sha512-a"],
    "@esbuild/aix-ppc64": ["@esbuild/aix-ppc64@0.25.12", "", { "os": "aix", "cpu": "ppc64" }, "sha512-b"],
    "a/@b/c": ["@b/c@1.0.0", "", {}, "sha512-c"],
  }, }`;
  const p = pacchettiDaLock(lock);
  assert.deepEqual(p.map(x => [x.nome, x.versione, x.sistema]).sort(), [['@b/c', '1.0.0', null], ['@esbuild/aix-ppc64', '0.25.12', 'aix/ppc64'], ['zod', '4.6.6', null]]);
  assert.equal(percorsoDaChiave('a/@b/c'), 'node_modules/a/node_modules/@b/c');
});

test('licenze: package.json in tutte le forme, testo del file, righe della build del widget', () => {
  assert.equal(licenzaDi({ license: 'MIT' }), 'MIT');
  assert.equal(licenzaDi({ license: { type: 'ISC' } }), 'ISC');
  assert.equal(licenzaDi({ licenses: [{ type: 'MIT' }, 'Apache-2.0'] }), 'MIT OR Apache-2.0');
  assert.equal(licenzaDi({}), null);
  assert.equal(licenzaDaTesto('MIT License\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software'), 'MIT');
  assert.equal(licenzaDaTesto('                                 Apache License\n                           Version 2.0, January 2004'), 'Apache-2.0', 'intestazione del file vero');
  assert.equal(licenzaDaTesto('Licensed under the Apache License, Version 2.0'), 'Apache-2.0');
  assert.equal(licenzaDaTesto('Copyright (c) someone. All rights reserved.'), null);
  const build = licenzeDallaBuild('/*! widget, under these licenses:\n\n@supabase/supabase-js 2.118.0 (MIT)\n\nMIT License\n\ntslib 2.8.1 (0BSD)\n*/\nvar x = "a 1.0.0 (MIT)";');
  assert.deepEqual([...build], [['@supabase/supabase-js@2.118.0', 'MIT'], ['tslib@2.8.1', '0BSD']]);
});

test('licenze semplici e da guardare', () => {
  for (const l of ['MIT', '(MIT OR CC0-1.0)', 'Apache-2.0 AND MIT', '(MPL-2.0 OR Apache-2.0)', '0BSD']) assert.ok(semplice(l), l);
  for (const l of ['MPL-2.0', 'OFL-1.1', 'SEE LICENSE IN LICENSE', 'non dichiarata', 'MIT AND GPL-3.0', '', null]) assert.ok(!semplice(l), String(l));
  assert.match(LICENZE_IMMAGINI.redis('7.4.11'), /RSALv2 o SSPLv1/);
  assert.match(LICENZE_IMMAGINI.redis('7.2.5'), /BSD-3-Clause/);
  assert.match(LICENZE_IMMAGINI.redis('8.0.1'), /AGPLv3/);
  assert.match(LICENZE_IMMAGINI.redis(null), /da verificare/);
});

test('immagini del compose: etichetta, impronta, etichetta mancante = latest', () => {
  const compose = 'name: x\nservices:\n  db:\n    # nota\n    image: postgres:17-alpine\n  cache:\n    image: redis:7-alpine@sha256:abc\n  posta:\n    image: axllent/mailpit\n  locale:\n    image: localhost:5000/foo/bar:1.2\nvolumes:\n  dati:\n    name: y\n';
  assert.deepEqual(immaginiDaCompose(compose).map(i => [i.servizio, i.immagine, i.etichetta, i.impronta]), [
    ['db', 'postgres', '17-alpine', null], ['cache', 'redis', '7-alpine', 'sha256:abc'], ['posta', 'axllent/mailpit', 'latest', null], ['locale', 'localhost:5000/foo/bar', '1.2', null],
  ]);
  assert.equal(impronta('a\r\nb\r\n'), impronta('a\nb\n'), 'stessa impronta con i ritorni a capo di Windows');
});

test('controllo dell’inventario: file cambiati, immagine senza impronta né motivo, impronta non controllata nel registro', () => {
  const radice = mkdtempSync(join(tmpdir(), 'inventario-'));
  try {
    mkdirSync(join(radice, 'backend/infra'), { recursive: true });
    mkdirSync(join(radice, 'backend/piattaforma'), { recursive: true });
    const lock = '{ "packages": { "zod": ["zod@4.6.6", "", {}, "x"], }, }';
    const compose = 'services:\n  postgres:\n    image: postgres:17-alpine\n  foo:\n    image: foo:1\n  redis:\n    image: redis:7-alpine@sha256:abc\n';
    writeFileSync(join(radice, 'backend/piattaforma/bun.lock'), lock);
    writeFileSync(join(radice, 'backend/infra/compose.yaml'), compose);
    const salvato = {
      fonti: { server: { impronta: impronta(lock) }, compose: { impronta: impronta(compose) } },
      immagini: immaginiDaCompose(compose),
    };
    // Dal 26/12/2026 nessuna eccezione: anche un Postgres senza impronta va segnalato.
    assert.deepEqual(ECCEZIONI, {}, 'nessuna immagine lasciata apposta senza impronta');
    assert.deepEqual(problemi(salvato, radice), [
      'immagine di postgres senza impronta e senza motivo scritto',
      'immagine di foo senza impronta e senza motivo scritto',
      'impronta di redis non ancora controllata nel registro (node tools/inventario-componenti.mjs registro)',
    ]);
    salvato.immagini.find(i => i.servizio === 'redis').registro = { data: '2026-12-25', trovata: true };
    writeFileSync(join(radice, 'backend/piattaforma/bun.lock'), lock.replace('4.6.6', '4.6.7'));
    assert.deepEqual(problemi(salvato, radice), ['backend/piattaforma/bun.lock cambiato', 'immagine di postgres senza impronta e senza motivo scritto', 'immagine di foo senza impronta e senza motivo scritto']);
    assert.deepEqual(problemi(null, radice), ['inventario assente']);
  } finally { rmSync(radice, { recursive: true, force: true }); }
});

test('INVENTARIO-COMPONENTI.json in pari con lockfile e compose del progetto (OPS-07)', () => {
  const file = join(RADICE, FILE.json);
  assert.ok(existsSync(file), 'manca l’inventario: node tools/inventario-componenti.mjs scrivi, poi registro');
  assert.deepEqual(problemi(JSON.parse(readFileSync(file, 'utf8'))), [], 'rigenerare con node tools/inventario-componenti.mjs scrivi (e registro per le impronte nuove)');
});
