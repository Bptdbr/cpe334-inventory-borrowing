-- Additive, idempotent migration for F-11 item categories (FR-21, AC-90, D-28)
ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "category" VARCHAR(50);
