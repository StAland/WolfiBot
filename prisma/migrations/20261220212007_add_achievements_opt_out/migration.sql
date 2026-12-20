-- AlterTable
ALTER TABLE "TwitchUser" ADD COLUMN     "achievementsOptOut" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "username" DROP NOT NULL,
ALTER COLUMN "displayName" DROP NOT NULL;
