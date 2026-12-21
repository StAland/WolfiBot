-- ============================================================
-- WolfiAchievements: Twitch-Profilbild beim Opt-out schützen
-- ============================================================

CREATE OR REPLACE FUNCTION public.protect_opted_out_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW."achievementsOptOut" = TRUE THEN
        NEW.username := NULL;
        NEW."displayName" := NULL;
        NEW."profileImageUrl" := NULL;
        NEW."followedAt" := NULL;
        NEW."isSubscriber" := FALSE;
        NEW."subscriptionTier" := NULL;
        NEW."highestSharedWatchStreak" := 0;
    END IF;

    RETURN NEW;
END;
$$;