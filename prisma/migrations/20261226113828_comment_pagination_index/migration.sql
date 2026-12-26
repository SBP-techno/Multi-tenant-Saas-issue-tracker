-- DropIndex
DROP INDEX "Comment_orgId_issueId_idx";

-- CreateIndex
CREATE INDEX "Comment_orgId_issueId_createdAt_id_idx" ON "Comment"("orgId", "issueId", "createdAt", "id");
