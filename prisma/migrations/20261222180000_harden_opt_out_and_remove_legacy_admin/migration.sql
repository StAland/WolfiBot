
-- ============================================================
-- WolfiAchievements: Opt-out vollständig absichern
-- und veraltetes TwitchUser.isAdmin entfernen
-- ============================================================


-- 1. Gemeinsame Funktion zum Sperren und Prüfen eines Benutzers.
--    Die Zeilensperre verhindert parallele Schreibvorgänge
--    während der Aktivierung des Opt-outs.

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
--    Funktioniert für INSERT und UPDATE und berücksichtigt
--    auch einen Wechsel des Benutzers.

CREATE OR REPLACE FUNCTION public.prevent_opted_out_user_data()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_allowed BOOLEAN;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF OLD."userId" IS DISTINCT FROM NEW."userId" THEN
            v_allowed := public.lock_achievement_user(OLD."userId");

            IF NOT v_allowed THEN
                RAISE EXCEPTION
                    'Datenspeicherung für diesen Twitch-Nutzer ist deaktiviert.'
                    USING ERRCODE = '42501';
            END IF;
        END IF;
    END IF;

    v_allowed := public.lock_achievement_user(NEW."userId");

    IF NOT v_allowed THEN
        RAISE EXCEPTION
            'Datenspeicherung für diesen Twitch-Nutzer ist deaktiviert.'
            USING ERRCODE = '42501';
    END IF;

    RETURN NEW;
END;
$$;


-- 3. Bestehende Schutztrigger für personenbezogene Daten
--    bleiben erhalten. Sitzungen und Rollenzuweisungen
--    erhalten denselben Schutz.

CREATE TRIGGER "UserSession_opt_out_guard"
BEFORE INSERT OR UPDATE
ON public."UserSession"
FOR EACH ROW
EXECUTE FUNCTION public.prevent_opted_out_user_data();


CREATE TRIGGER "UserRole_opt_out_guard"
BEFORE INSERT OR UPDATE
ON public."UserRole"
FOR EACH ROW
EXECUTE FUNCTION public.prevent_opted_out_user_data();


-- 4. Löschfunktion erweitern.
--    Beim Aktivieren des Opt-outs werden zusätzlich
--    alle Website-Sitzungen und Rollenzuweisungen gelöscht.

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

    DELETE FROM public."UserSession"
    WHERE "userId" = NEW.id;

    DELETE FROM public."UserRole"
    WHERE "userId" = NEW.id;

    RETURN NEW;
END;
$$;


-- 5. Veraltetes Datenbankfeld entfernen.
--    Die ADMIN-Rolle und das Rollenberechtigungssystem
--    bleiben davon unberührt.

ALTER TABLE public."TwitchUser"
DROP COLUMN "isAdmin";
