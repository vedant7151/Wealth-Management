-- Additive only: GIN full-text index on DocumentChunk for hybrid search
-- (Postgres FTS / lexical ranking fused with pgvector L2 distance via RRF).
--
-- CONCURRENTLY avoids holding a write lock during index creation, so run
-- each statement outside an explicit transaction block (autocommit mode).

CREATE INDEX CONCURRENTLY IF NOT EXISTS "DocumentChunk_content_fts_idx"
    ON "DocumentChunk" USING gin (to_tsvector('english', coalesce("title", '') || ' ' || "content"));
