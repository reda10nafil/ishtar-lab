import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261121200245 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "connector_app" drop constraint if exists "connector_app_provider_unique";`);
    this.addSql(`create table if not exists "connector_app" ("id" text not null, "provider" text not null, "secret" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "connector_app_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_connector_app_provider_unique" ON "connector_app" ("provider") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_connector_app_deleted_at" ON "connector_app" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "connector_app" cascade;`);
  }

}
