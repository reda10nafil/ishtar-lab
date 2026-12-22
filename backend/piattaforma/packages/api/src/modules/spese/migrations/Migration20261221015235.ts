import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261221015235 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "spesa" ("id" text not null, "data" text not null, "fornitore" text not null, "categoria" text not null, "importo_centesimi" integer not null, "iva_centesimi" integer null, "ricevuta" boolean not null default false, "nota" text null, "autore" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "spesa_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_spesa_deleted_at" ON "spesa" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_spesa_data" ON "spesa" ("data") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_spesa_categoria" ON "spesa" ("categoria") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "spesa" cascade;`);
  }

}
