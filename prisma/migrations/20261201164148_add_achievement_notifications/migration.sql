-- AlterTable
ALTER TABLE "Achievement" ADD COLUMN     "announceInDiscord" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "announceInTwitch" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showOnProfile" BOOLEAN NOT NULL DEFAULT true;
