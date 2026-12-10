-- Additive, idempotent non-unique search indexes for F-11 performance (NFR-09, AC-91, D-30)
CREATE INDEX IF NOT EXISTS "items_name_idx" ON "items"("name");
CREATE INDEX IF NOT EXISTS "items_status_idx" ON "items"("status");
CREATE INDEX IF NOT EXISTS "items_category_idx" ON "items"("category");
