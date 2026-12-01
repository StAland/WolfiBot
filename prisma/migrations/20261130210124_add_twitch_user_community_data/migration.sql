-- AlterTable
ALTER TABLE "TwitchUser" ADD COLUMN     "followedAt" TIMESTAMP(3),
ADD COLUMN     "isSubscriber" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "subscriptionTier" TEXT;
