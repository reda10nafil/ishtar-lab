import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261223132657 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "campagna_marketing" add column if not exists "codice" text null, add column if not exists "budget_centesimi" integer null, add column if not exists "fine_il" timestamptz null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "campagna_marketing" drop column if exists "codice", drop column if exists "budget_centesimi", drop column if exists "fine_il";`);
  }

}
