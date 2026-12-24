import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261223221546 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "movimento_scorta" drop constraint if exists "movimento_scorta_articolo_id_deposito_id_movimento_id_unique";`);
    this.addSql(`create table if not exists "movimento_scorta" ("id" text not null, "articolo_id" text not null, "deposito_id" text not null, "movimento_id" text not null, "voce" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "movimento_scorta_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_movimento_scorta_deleted_at" ON "movimento_scorta" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_movimento_scorta_articolo_id_deposito_id_movimento_id_unique" ON "movimento_scorta" ("articolo_id", "deposito_id", "movimento_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "movimento_scorta" cascade;`);
  }

}
