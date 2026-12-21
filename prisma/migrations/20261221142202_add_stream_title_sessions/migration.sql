-- CreateTable
CREATE TABLE "StreamTitleSession" (
    "id" TEXT NOT NULL,
    "streamId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "StreamTitleSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StreamTitleSession_streamId_startedAt_idx" ON "StreamTitleSession"("streamId", "startedAt");

-- AddForeignKey
ALTER TABLE "StreamTitleSession" ADD CONSTRAINT "StreamTitleSession_streamId_fkey" FOREIGN KEY ("streamId") REFERENCES "Stream"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
