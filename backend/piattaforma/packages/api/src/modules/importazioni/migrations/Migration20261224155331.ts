import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261224155331 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "riga_csv" drop constraint if exists "riga_csv_lotto_id_riga_unique";`);
    this.addSql(`alter table if exists "profilo_csv" drop constraint if exists "profilo_csv_chiave_versione_unique";`);
    this.addSql(`create table if not exists "foto_caricata" ("id" text not null, "file_id" text not null, "url" text not null, "impronta" text not null, "peso" integer not null, "tipo" text not null, "larghezza" integer not null, "altezza" integer not null, "creato_da" text null, "rimossa_il" timestamptz null, "rimossa_da" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "foto_caricata_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_foto_caricata_deleted_at" ON "foto_caricata" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_foto_caricata_impronta" ON "foto_caricata" ("impronta") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_foto_caricata_url" ON "foto_caricata" ("url") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "lotto_csv" ("id" text not null, "nome_file" text not null, "peso" integer not null, "impronta" text not null, "codifica" text not null, "separatore" text not null, "mappatura" jsonb not null, "righe_totali" integer not null, "stato" text check ("stato" in ('aperto', 'concluso', 'annullato')) not null default 'aperto', "creato_da" text null, "concluso_il" timestamptz null, "annullato_il" timestamptz null, "annullato_da" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "lotto_csv_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_lotto_csv_deleted_at" ON "lotto_csv" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_lotto_csv_impronta" ON "lotto_csv" ("impronta") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_lotto_csv_stato" ON "lotto_csv" ("stato") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "profilo_csv" ("id" text not null, "fornitore" text not null, "chiave" text not null, "versione" integer not null, "colonne" jsonb not null, "separatore" text null, "aggiorna" boolean not null default false, "creato_da" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "profilo_csv_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_profilo_csv_deleted_at" ON "profilo_csv" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_profilo_csv_chiave_versione_unique" ON "profilo_csv" ("chiave", "versione") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "riga_csv" ("id" text not null, "lotto_id" text not null, "riga" integer not null, "sku" text not null, "esito" text check ("esito" in ('creato', 'aggiornato', 'invariato', 'saltato', 'errore', 'conflitto')) not null, "motivo" text null, "prodotto_id" text null, "valori" jsonb null, "annullamento" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "riga_csv_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_riga_csv_deleted_at" ON "riga_csv" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_riga_csv_lotto_id_riga_unique" ON "riga_csv" ("lotto_id", "riga") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "foto_caricata" cascade;`);

    this.addSql(`drop table if exists "lotto_csv" cascade;`);

    this.addSql(`drop table if exists "profilo_csv" cascade;`);

    this.addSql(`drop table if exists "riga_csv" cascade;`);
  }

}
