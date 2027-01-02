import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddViewCount1798899925051 implements MigrationInterface {
  name = 'AddViewCount1798899925051';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "videos" ADD "view_count" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_88264d9c393b4517061271d940" ON "videos" ("category_id", "published_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_88264d9c393b4517061271d940"`,
    );
    await queryRunner.query(`ALTER TABLE "videos" DROP COLUMN "view_count"`);
  }
}
