import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261221010022 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "recensione" drop constraint if exists "recensione_cliente_id_prodotto_id_unique";`);
    this.addSql(`create table if not exists "recensione" ("id" text not null, "prodotto_id" text not null, "cliente_id" text null, "ordine_id" text null, "nome" text not null, "voto" integer not null, "titolo" text null, "testo" text not null, "stato" text check ("stato" in ('in_attesa', 'pubblicata', 'nascosta')) not null default 'in_attesa', "fonte" text not null default 'altro', "acquisto_verificato" boolean not null default false, "risposta" text null, "risposta_autore" text null, "risposta_il" timestamptz null, "pubblicata_il" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "recensione_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_recensione_deleted_at" ON "recensione" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_recensione_prodotto_id" ON "recensione" ("prodotto_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_recensione_stato" ON "recensione" ("stato") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_recensione_cliente_id_prodotto_id_unique" ON "recensione" ("cliente_id", "prodotto_id") WHERE cliente_id IS NOT NULL AND deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "recensione" cascade;`);
  }

}
