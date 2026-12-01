-- CreateTable
CREATE TABLE "ChannelPointRedemption" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "streamId" TEXT,
    "rewardId" TEXT NOT NULL,
    "rewardTitle" TEXT NOT NULL,
    "cost" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "redeemedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChannelPointRedemption_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChannelPointRedemption_userId_idx" ON "ChannelPointRedemption"("userId");

-- CreateIndex
CREATE INDEX "ChannelPointRedemption_channelId_redeemedAt_idx" ON "ChannelPointRedemption"("channelId", "redeemedAt");

-- CreateIndex
CREATE INDEX "ChannelPointRedemption_streamId_idx" ON "ChannelPointRedemption"("streamId");

-- AddForeignKey
ALTER TABLE "ChannelPointRedemption" ADD CONSTRAINT "ChannelPointRedemption_userId_fkey" FOREIGN KEY ("userId") REFERENCES "TwitchUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChannelPointRedemption" ADD CONSTRAINT "ChannelPointRedemption_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "TwitchChannel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChannelPointRedemption" ADD CONSTRAINT "ChannelPointRedemption_streamId_fkey" FOREIGN KEY ("streamId") REFERENCES "Stream"("id") ON DELETE SET NULL ON UPDATE CASCADE;
