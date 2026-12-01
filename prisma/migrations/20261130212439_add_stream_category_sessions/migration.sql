-- CreateTable
CREATE TABLE "StreamCategorySession" (
    "id" TEXT NOT NULL,
    "streamId" TEXT NOT NULL,
    "categoryId" TEXT,
    "categoryName" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "StreamCategorySession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StreamCategorySession_streamId_startedAt_idx" ON "StreamCategorySession"("streamId", "startedAt");

-- AddForeignKey
ALTER TABLE "StreamCategorySession" ADD CONSTRAINT "StreamCategorySession_streamId_fkey" FOREIGN KEY ("streamId") REFERENCES "Stream"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
