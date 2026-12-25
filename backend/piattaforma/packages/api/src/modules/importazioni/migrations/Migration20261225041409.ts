import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261225041409 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "lotto_csv" add column if not exists "origine" text check ("origine" in ('csv', 'blocco')) not null default 'csv';`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_lotto_csv_origine" ON "lotto_csv" ("origine") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop index if exists "IDX_lotto_csv_origine";`);
    this.addSql(`alter table if exists "lotto_csv" drop column if exists "origine";`);
  }

}
