-- AlterEnum
ALTER TYPE "LoanStatus" ADD VALUE IF NOT EXISTS 'RETURNED';

-- AlterTable: add due_at (with backfill for existing Sprint 1 rows) and returned_at
ALTER TABLE "loans" ADD COLUMN "due_at" TIMESTAMPTZ DEFAULT (CURRENT_TIMESTAMP + INTERVAL '7 days');
ALTER TABLE "loans" ADD COLUMN "returned_at" TIMESTAMPTZ;

UPDATE "loans"
SET "due_at" = "checked_out_at" + INTERVAL '7 days'
WHERE "due_at" IS NULL;

ALTER TABLE "loans" ALTER COLUMN "due_at" SET NOT NULL;
