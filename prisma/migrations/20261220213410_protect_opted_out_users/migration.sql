
-- ============================================================
-- WolfiAchievements: Datenbankschutz für Achievement-Opt-out
-- ============================================================


-- 1. TwitchUser-Zeile sperren und Opt-out-Status prüfen.

CREATE OR REPLACE FUNCTION public.lock_achievement_user(
    p_user_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    v_opted_out BOOLEAN;
BEGIN
    SELECT "achievementsOptOut"
    INTO v_opted_out
    FROM public."TwitchUser"
    WHERE id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;

    RETURN NOT v_opted_out;
END;
$$;


-- 2. Gemeinsamer Schreibschutz für personenbezogene Datensätze.

CREATE OR REPLACE FUNCTION public.prevent_opted_out_user_data()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_allowed BOOLEAN;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        -- Bei Besitzerwechsel auch den bisherigen Besitzer prüfen.
        IF OLD."userId" IS DISTINCT FROM NEW."userId" THEN
            v_allowed := public.lock_achievement_user(OLD."userId");

            IF NOT v_allowed THEN
                RAISE EXCEPTION
                    'Datenspeicherung für diesen Twitch-Nutzer ist deaktiviert.'
                    USING ERRCODE = '42501';
            END IF;
        END IF;
    END IF;

    -- Neuen bzw. aktuellen Besitzer prüfen.
    v_allowed := public.lock_achievement_user(NEW."userId");

    IF NOT v_allowed THEN
        RAISE EXCEPTION
            'Datenspeicherung für diesen Twitch-Nutzer ist deaktiviert.'
            USING ERRCODE = '42501';
    END IF;

    RETURN NEW;
END;
$$;


CREATE TRIGGER "ChatActivity_opt_out_guard"
BEFORE INSERT OR UPDATE
ON public."ChatActivity"
FOR EACH ROW
EXECUTE FUNCTION public.prevent_opted_out_user_data();


CREATE TRIGGER "UserAchievement_opt_out_guard"
BEFORE INSERT OR UPDATE
ON public."UserAchievement"
FOR EACH ROW
EXECUTE FUNCTION public.prevent_opted_out_user_data();


CREATE TRIGGER "ChannelPointRedemption_opt_out_guard"
BEFORE INSERT OR UPDATE
ON public."ChannelPointRedemption"
FOR EACH ROW
EXECUTE FUNCTION public.prevent_opted_out_user_data();


-- 3. TwitchUser-Profil bei aktivem Opt-out bereinigen.

CREATE OR REPLACE FUNCTION public.protect_opted_out_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW."achievementsOptOut" = TRUE THEN
        NEW.username := NULL;
        NEW."displayName" := NULL;
        NEW."followedAt" := NULL;
        NEW."isSubscriber" := FALSE;
        NEW."subscriptionTier" := NULL;
        NEW."highestSharedWatchStreak" := 0;
    END IF;

    RETURN NEW;
END;
$$;


CREATE TRIGGER "TwitchUser_opt_out_profile_guard"
BEFORE INSERT OR UPDATE
ON public."TwitchUser"
FOR EACH ROW
EXECUTE FUNCTION public.protect_opted_out_user_profile();


-- 4. Sämtliche personenbezogenen Daten beim Aktivieren
-- des Opt-outs automatisch löschen.

CREATE OR REPLACE FUNCTION public.delete_opted_out_user_data()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    DELETE FROM public."ChatActivity"
    WHERE "userId" = NEW.id;

    DELETE FROM public."UserAchievement"
    WHERE "userId" = NEW.id;

    DELETE FROM public."ChannelPointRedemption"
    WHERE "userId" = NEW.id;

    RETURN NEW;
END;
$$;


CREATE TRIGGER "TwitchUser_opt_out_delete"
AFTER UPDATE OF "achievementsOptOut"
ON public."TwitchUser"
FOR EACH ROW
WHEN (
    OLD."achievementsOptOut" = FALSE
    AND NEW."achievementsOptOut" = TRUE
)
EXECUTE FUNCTION public.delete_opted_out_user_data();
