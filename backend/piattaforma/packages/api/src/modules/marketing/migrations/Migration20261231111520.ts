import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261231111520 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "esclusione_contatto" drop constraint if exists "esclusione_contatto_impronta_unique";`);
    this.addSql(`create table if not exists "esclusione_contatto" ("id" text not null, "impronta" text not null, "sale" text not null, "fonte" text not null, "cliente_id" text null, "quando" timestamptz not null, "tolta_il" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "esclusione_contatto_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_esclusione_contatto_impronta_unique" ON "esclusione_contatto" ("impronta") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_esclusione_contatto_deleted_at" ON "esclusione_contatto" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "scelta_contatto" ("id" text not null, "cliente_id" text not null, "azione" text check ("azione" in ('dato', 'modificato', 'tolto')) not null, "finalita" text[] not null, "fonte" text not null, "dopo_revoca_del" timestamptz null, "chi" text null, "quando" timestamptz not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "scelta_contatto_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_scelta_contatto_deleted_at" ON "scelta_contatto" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_scelta_contatto_cliente_id" ON "scelta_contatto" ("cliente_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "esclusione_contatto" cascade;`);

    this.addSql(`drop table if exists "scelta_contatto" cascade;`);
  }

}
