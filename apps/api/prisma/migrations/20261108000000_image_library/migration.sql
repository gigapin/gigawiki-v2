ALTER TABLE "images" ADD COLUMN "width" INTEGER,
ADD COLUMN "height" INTEGER,
ADD COLUMN "size" INTEGER,
ADD COLUMN "parentId" TEXT;
CREATE INDEX "images_createdById_type_createdAt_idx" ON "images"("createdById", "type", "createdAt");
CREATE INDEX "images_parentId_idx" ON "images"("parentId");
ALTER TABLE "images" ADD CONSTRAINT "images_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;
