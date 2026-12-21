-- 1. Neue Spalte zunächst nullable anlegen
ALTER TABLE "AchievementGroup"
ADD COLUMN "type" TEXT;

-- 2. Bisherige Typen aus den Achievements übernehmen
UPDATE "AchievementGroup" AS ag
SET "type" = (
    SELECT a."type"
    FROM "Achievement" AS a
    WHERE a."groupId" = ag."id"
    LIMIT 1
);

-- 3. Kategorien ohne bisherige Achievements auf manual setzen
UPDATE "AchievementGroup"
SET "type" = 'manual'
WHERE "type" IS NULL;

-- 4. Neue Spalte verpflichtend machen
ALTER TABLE "AchievementGroup"
ALTER COLUMN "type" SET NOT NULL;

-- 5. type aus Achievement entfernen
ALTER TABLE "Achievement"
DROP COLUMN "type";