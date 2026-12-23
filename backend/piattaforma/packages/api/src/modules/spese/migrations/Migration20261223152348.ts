import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261223152348 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "spesa" add column if not exists "ricevuta_chiave" text null, add column if not exists "ricevuta_nome" text null, add column if not exists "ricevuta_tipo" text null, add column if not exists "ricevuta_byte" integer null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "spesa" drop column if exists "ricevuta_chiave", drop column if exists "ricevuta_nome", drop column if exists "ricevuta_tipo", drop column if exists "ricevuta_byte";`);
  }

}
