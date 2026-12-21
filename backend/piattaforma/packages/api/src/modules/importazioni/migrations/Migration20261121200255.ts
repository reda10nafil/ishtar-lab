import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261121200255 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "ordine_esterno" drop constraint if exists "ordine_esterno_fonte_id_esterno_unique";`);
    this.addSql(`alter table if exists "collegamento_esterno" drop constraint if exists "collegamento_esterno_fonte_tipo_id_esterno_unique";`);
    this.addSql(`create table if not exists "collegamento_esterno" ("id" text not null, "fonte" text not null, "tipo" text check ("tipo" in ('variante', 'cliente', 'ordine')) not null, "id_esterno" text not null, "id_ishtar" text not null, "ultimo_sync" timestamptz not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "collegamento_esterno_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_collegamento_esterno_deleted_at" ON "collegamento_esterno" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_collegamento_esterno_fonte_tipo_id_esterno_unique" ON "collegamento_esterno" ("fonte", "tipo", "id_esterno") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_collegamento_esterno_id_ishtar" ON "collegamento_esterno" ("id_ishtar") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "lotto_importazione" ("id" text not null, "provider" text not null, "fonte" text not null, "stato" text check ("stato" in ('anteprima', 'in_corso', 'completato', 'scaduto')) not null default 'anteprima', "voci" jsonb not null, "riepilogo" jsonb not null, "posizione" integer not null default 0, "scade_il" timestamptz not null, "completato_il" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "lotto_importazione_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_lotto_importazione_deleted_at" ON "lotto_importazione" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_lotto_importazione_provider" ON "lotto_importazione" ("provider") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_lotto_importazione_stato" ON "lotto_importazione" ("stato") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "ordine_esterno" ("id" text not null, "fonte" text not null, "id_esterno" text not null, "numero" text not null, "data" timestamptz null, "stato" text not null, "valuta" text not null, "totale" numeric not null, "email" text null, "cliente_id" text null, "righe" jsonb not null, "raw_totale" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "ordine_esterno_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ordine_esterno_deleted_at" ON "ordine_esterno" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_ordine_esterno_fonte_id_esterno_unique" ON "ordine_esterno" ("fonte", "id_esterno") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ordine_esterno_cliente_id" ON "ordine_esterno" ("cliente_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "collegamento_esterno" cascade;`);

    this.addSql(`drop table if exists "lotto_importazione" cascade;`);

    this.addSql(`drop table if exists "ordine_esterno" cascade;`);
  }

}
