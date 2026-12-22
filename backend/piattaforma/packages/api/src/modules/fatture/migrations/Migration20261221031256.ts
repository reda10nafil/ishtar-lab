import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261221031256 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "fattura" drop constraint if exists "fattura_anno_numero_unique";`);
    this.addSql(`create table if not exists "fattura" ("id" text not null, "anno" integer null, "numero" integer null, "stato" text check ("stato" in ('bozza', 'inviata', 'pagata', 'annullata')) not null default 'bozza', "rivenditore_id" text not null, "destinatario" jsonb not null, "giorni_pagamento" integer not null default 14, "data_emissione" text null, "scadenza" text null, "pagata_il" text null, "annullata_il" text null, "righe" jsonb not null, "totale_centesimi" integer not null, "nota" text null, "autore" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "fattura_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_fattura_deleted_at" ON "fattura" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_fattura_stato" ON "fattura" ("stato") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_fattura_rivenditore_id" ON "fattura" ("rivenditore_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_fattura_anno_numero_unique" ON "fattura" ("anno", "numero") WHERE numero IS NOT NULL AND deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "fattura" cascade;`);
  }

}
