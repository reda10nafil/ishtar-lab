import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261223162551 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "conversazione_cliente" add column if not exists "ultima_direzione" text check ("ultima_direzione" in ('entrata', 'uscita')) null;`);
    // Conversazioni già aperte: di chi è l'ultimo messaggio si legge dai messaggi (ticket 24).
    this.addSql(`update "conversazione_cliente" c set "ultima_direzione" = (select m."direzione" from "messaggio_cliente" m where m."conversazione_id" = c."id" and m."deleted_at" is null order by m."quando" desc, m."created_at" desc limit 1) where c."ultima_direzione" is null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "conversazione_cliente" drop column if exists "ultima_direzione";`);
  }

}
