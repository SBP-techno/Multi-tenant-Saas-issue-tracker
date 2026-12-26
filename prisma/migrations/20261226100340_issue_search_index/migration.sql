-- This is an empty migration.
CREATE INDEX "Issue_search_idx" ON "Issue"
  USING GIN (to_tsvector('english', title || ' ' || description));