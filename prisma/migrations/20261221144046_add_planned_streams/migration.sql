/*
  Warnings:

  - You are about to drop the column `title` on the `Stream` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Stream" DROP COLUMN "title";

-- CreateTable
CREATE TABLE "PlannedStream" (
    "id" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "isCancelled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlannedStream_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlannedStreamGame" (
    "id" TEXT NOT NULL,
    "plannedStreamId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PlannedStreamGame_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PlannedStream_scheduledAt_idx" ON "PlannedStream"("scheduledAt");

-- CreateIndex
CREATE INDEX "PlannedStreamGame_plannedStreamId_startsAt_idx" ON "PlannedStreamGame"("plannedStreamId", "startsAt");

-- AddForeignKey
ALTER TABLE "PlannedStreamGame" ADD CONSTRAINT "PlannedStreamGame_plannedStreamId_fkey" FOREIGN KEY ("plannedStreamId") REFERENCES "PlannedStream"("id") ON DELETE CASCADE ON UPDATE CASCADE;
