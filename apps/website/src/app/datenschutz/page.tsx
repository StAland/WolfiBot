
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Datenschutzerklärung | Eiswolfth Achievements",
  description:
    "Informationen zur Verarbeitung personenbezogener Daten auf WolfiAchievements.",
};

export default function DatenschutzPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-12 md:py-16">
      <header className="mb-10">
        <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary">
          Rechtliches
        </p>

        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          Datenschutzerklärung
        </h1>

        <p className="mt-4 text-sm text-muted">
          Stand: Dezember 2026
        </p>
      </header>

      <article className="space-y-10 text-sm leading-7 text-foreground md:text-base">
        <section>
          <h2 className="mb-3 text-xl font-bold">1. Verantwortlicher</h2>

          <p>
            Verantwortlich für die Verarbeitung personenbezogener Daten im
            Zusammenhang mit WolfiAchievements ist der Betreiber des Projekts
            unter dem Namen Wolfi (Eiswolfth).
          </p>

          <p className="mt-3">
            Für Datenschutzanfragen und Kontaktaufnahme kann das bevollmächtigte
            Management von Eiswolfth kontaktiert werden: RAHFT Management GmbH.
          </p>

          <p className="mt-3">
            Die aktuellen Kontaktdaten und die Anschrift sind dem offiziellen
            Impressum von Eiswolfth zu entnehmen:
          </p>

          <p className="mt-3">
            <a
              href="https://rahft.com/talents/eiswolfth/#imprint"
              target="_blank"
              rel="noopener noreferrer"
              className="break-all text-primary underline underline-offset-4 hover:opacity-80"
            >
              Offizielles Impressum von Eiswolfth
            </a>
          </p>

          <p className="mt-3">
            RAHFT ist bevollmächtigt, Datenschutzanfragen im Namen des
            Verantwortlichen entgegenzunehmen und deren Bearbeitung zu
            koordinieren.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            2. Allgemeine Hinweise zur Datenverarbeitung
          </h2>

          <p>
            WolfiAchievements ist eine Plattform für die Erfassung,
            Berechnung und öffentliche Anzeige von Community-Achievements
            im Zusammenhang mit dem Twitch-Kanal Eiswolfth.
          </p>

          <p className="mt-3">Die Verarbeitung personenbezogener Daten erfolgt insbesondere, um:</p>

          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>die Anmeldung über Twitch zu ermöglichen,</li>
            <li>Benutzerprofile bereitzustellen,</li>
            <li>Chataktivitäten und bestimmte Twitch-Ereignisse für die Achievement-Berechnung auszuwerten,</li>
            <li>Achievement-Fortschritte zu erfassen und zu dokumentieren,</li>
            <li>Ranglisten und öffentliche Profile bereitzustellen,</li>
            <li>die Plattform technisch sicher und zuverlässig zu betreiben.</li>
          </ul>

          <p className="mt-3">
            Als Rechtsgrundlage kommt insbesondere Art. 6 Abs. 1 lit. b DSGVO
            für die Bereitstellung der angebotenen Community-Funktionen und
            die damit verbundene Verarbeitung in Betracht.
          </p>

          <p className="mt-3">
            Für die technische Bereitstellung, Sicherheit und den Betrieb der
            Plattform kann Art. 6 Abs. 1 lit. f DSGVO als Rechtsgrundlage
            dienen. Das berechtigte Interesse liegt insbesondere im sicheren
            und zuverlässigen Betrieb der Plattform.
          </p>

          <p className="mt-3">
            Die Teilnahme an WolfiAchievements ist freiwillig. Nutzer können
            ihre Teilnahme jederzeit beenden. Die damit verbundene
            Datenlöschung wird in Abschnitt 11 beschrieben.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            3. Hosting und technische Infrastruktur
          </h2>

          <h3 className="mb-2 font-semibold">Server und Hosting</h3>

          <p>
            Die Website und der Twitch-Bot werden auf einem virtuellen Server
            (VPS Lite) der netcup GmbH betrieben.
          </p>

          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>Anbieter: netcup GmbH</li>
            <li>Produkt: VPS Lite</li>
            <li>Serverstandort: Europäische Union (genauer Standort wird nach Bereitstellung ergänzt)</li>
          </ul>

          <h3 className="mb-2 mt-5 font-semibold">Datenbank</h3>

          <p>Die Datenbank wird über Supabase betrieben.</p>

          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>Anbieter: Supabase</li>
            <li>Datenbankregion: eu-west-1</li>
            <li>Standort: Irland</li>
          </ul>

          <p className="mt-3">
            Im Rahmen des Betriebs können die Dienstleister technische und
            personenbezogene Daten verarbeiten, soweit dies für Hosting,
            Speicherung, Wartung und Bereitstellung der Plattform erforderlich
            ist.
          </p>

          <p className="mt-3">
            Hierzu können insbesondere Benutzerkontodaten, Achievement-Daten,
            technische Sitzungsdaten und technische Protokolldaten gehören.
          </p>

          <p className="mt-3">
            Die erforderlichen Auftragsverarbeitungsvereinbarungen und
            Datenschutzbedingungen mit den Dienstleistern werden vor
            Veröffentlichung geprüft und abgeschlossen.
          </p>

          <h3 className="mb-2 mt-5 font-semibold">
            Technische Protokolldaten
          </h3>

          <p>
            Beim Betrieb der Website und des Servers können technische
            Protokolldaten verarbeitet werden. Dazu können insbesondere
            gehören:
          </p>

          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>IP-Adressen,</li>
            <li>Datum und Uhrzeit von Zugriffen,</li>
            <li>angeforderte Ressourcen,</li>
            <li>Informationen über verwendete Browser und Betriebssysteme,</li>
            <li>technische Fehlermeldungen und sicherheitsrelevante Ereignisse.</li>
          </ul>

          <p className="mt-3">
            Die Verarbeitung dient der technischen Bereitstellung,
            Fehleranalyse, Sicherheit und Stabilität der Plattform.
          </p>

          <p className="mt-3">
            Technische Server- und Anwendungsprotokolle werden grundsätzlich
            maximal 30 Tage gespeichert und anschließend gelöscht. Eine
            darüber hinausgehende Speicherung kann im Einzelfall erforderlich
            sein, beispielsweise zur Aufklärung eines Sicherheitsvorfalls.
          </p>

          <p className="mt-3">
            Die konkreten Einstellungen werden nach Bereitstellung des Servers
            entsprechend umgesetzt.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">4. Anmeldung über Twitch</h2>

          <p>
            Die Anmeldung auf WolfiAchievements erfolgt über Twitch OAuth.
            Dabei werden über Twitch insbesondere folgende Daten abgerufen
            und verarbeitet:
          </p>

          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>Twitch-ID,</li>
            <li>Twitch-Benutzername,</li>
            <li>Anzeigename.</li>
          </ul>

          <p className="mt-3">
            Das Twitch-Profilbild wird unabhängig vom Anmeldevorgang regelmäßig
            über die Twitch-API abgerufen und in der Datenbank gespeichert.
          </p>

          <p className="mt-3">
            Die Anmeldung erfordert keine zusätzlichen Berechtigungen für den
            Zugriff auf besondere Twitch-Funktionen.
          </p>

          <p className="mt-3">
            Das Passwort des Twitch-Kontos wird von WolfiAchievements nicht
            verarbeitet oder gespeichert.
          </p>

          <p className="mt-3">
            Das beim Anmeldevorgang verwendete Twitch-Zugriffstoken wird nicht
            dauerhaft für den Community-Login gespeichert. Nach erfolgreicher
            Authentifizierung wird eine eigene Sitzung für WolfiAchievements
            erstellt.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            5. Benutzerprofile und öffentliche Anzeige
          </h2>

          <p>
            WolfiAchievements stellt öffentliche Benutzerprofile und eine
            öffentliche Rangliste bereit. Diese Inhalte sind grundsätzlich
            ohne Anmeldung für alle Besucher der Website sichtbar.
          </p>

          <p className="mt-3">
            Ein öffentliches Benutzerprofil kann insbesondere folgende
            Informationen enthalten:
          </p>

          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>Twitch-Benutzername und Anzeigename,</li>
            <li>Twitch-Profilbild,</li>
            <li>Zeitpunkt der Registrierung (Monat und Jahr),</li>
            <li>freigeschaltete Achievements,</li>
            <li>Fortschritt bei aktiven Achievements, die für das Profil freigegeben sind,</li>
            <li>aggregierte Anzahl der Chatnachrichten,</li>
            <li>Anzahl der besuchten Streams.</li>
          </ul>

          <p className="mt-3">
            Die öffentliche Rangliste zeigt insbesondere Benutzername
            beziehungsweise Anzeigename, Profilbild, Anzahl freigeschalteter
            Achievements und Ranglistenposition.
          </p>

          <p className="mt-3">
            Die Anzeige von Achievements im Profil richtet sich nach den
            jeweiligen Sichtbarkeitseinstellungen der Achievements. In der
            Rangliste werden alle aktiven freigeschalteten Achievements
            berücksichtigt.
          </p>

          <p className="mt-3">
            Einzelne Chatnachrichten oder detaillierte Chataktivitäten pro
            Stream werden nicht öffentlich angezeigt.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            6. Verarbeitung von Chataktivitäten
          </h2>

          <p>
            Der Twitch-Bot verarbeitet Chataktivitäten im Chat des Kanals
            Eiswolfth, um bestimmte Achievements zu berechnen.
          </p>

          <p className="mt-3">
            Dabei werden insbesondere folgende Daten verarbeitet:
          </p>

          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>Twitch-ID,</li>
            <li>Benutzername und Anzeigename,</li>
            <li>Anzahl der Chatnachrichten,</li>
            <li>Zuordnung der Chataktivitäten zu einem Stream.</li>
          </ul>

          <p className="mt-3">
            Die Anzahl der Nachrichten wird pro Nutzer und Stream erfasst
            und für die Berechnung verschiedener Achievements verwendet.
          </p>

          <p className="mt-3">
            Der Inhalt gewöhnlicher Chatnachrichten wird von WolfiAchievements
            nicht dauerhaft gespeichert.
          </p>

          <p className="mt-3">
            Die aggregierte Gesamtzahl der Chatnachrichten kann im öffentlichen
            Benutzerprofil angezeigt werden. Einzelne Chataktivitäten pro
            Stream werden dort nicht aufgeschlüsselt.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            7. Kanalpunkte und Watchstreaks
          </h2>

          <p>
            Im Rahmen bestimmter Twitch-Funktionen verarbeitet WolfiAchievements
            Informationen über Kanalpunkte-Einlösungen und geteilte Watchstreaks.
          </p>

          <p className="mt-3">
            Bei Kanalpunkte-Einlösungen können insbesondere folgende
            Informationen gespeichert werden:
          </p>

          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>Twitch-ID des Nutzers,</li>
            <li>zugehörige Kanal- und Streaminformationen,</li>
            <li>ID und Bezeichnung der Belohnung,</li>
            <li>Kosten der Einlösung,</li>
            <li>Status der Einlösung,</li>
            <li>Zeitpunkt der Einlösung.</li>
          </ul>

          <p className="mt-3">
            Bei geteilten Watchstreaks wird insbesondere die erreichte
            Streak-Anzahl verarbeitet, um entsprechende Achievement-Fortschritte
            zu berechnen.
          </p>

          <p className="mt-3">
            Diese Daten werden ausschließlich für die vorgesehenen Community-
            und Achievement-Funktionen verwendet.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            8. Achievement-Fortschritte und Speicherdauer
          </h2>

          <p>
            Die Plattform speichert Achievement-Fortschritte und Freischaltungen,
            um die langfristige Entwicklung der Community-Mitglieder abzubilden.
          </p>

          <p className="mt-3">Hierzu gehören insbesondere:</p>

          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>erreichte Fortschrittswerte,</li>
            <li>freigeschaltete Achievements,</li>
            <li>Zeitpunkt der Freischaltung,</li>
            <li>zugehörige Aktivitätsdaten.</li>
          </ul>

          <p className="mt-3">
            Die Daten werden grundsätzlich dauerhaft gespeichert, solange die
            Teilnahme des Nutzers aktiv ist und die Daten für die Berechnung,
            Dokumentation und Anzeige der Achievements benötigt werden.
          </p>

          <p className="mt-3">
            Es erfolgt keine regelmäßige automatische Löschung von Chataktivitäten,
            Kanalpunkte-Einlösungen oder Achievement-Fortschritten.
          </p>

          <p className="mt-3">
            Die Speicherung endet grundsätzlich mit einem Opt-out des Nutzers.
            Die damit verbundene Löschung wird in Abschnitt 11 beschrieben.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            9. Rollen und Berechtigungen
          </h2>

          <p>
            WolfiAchievements verfügt über ein internes Rollen- und
            Berechtigungssystem zur Verwaltung der Plattform.
          </p>

          <p className="mt-3">
            Dabei können Benutzern bestimmte Rollen zugewiesen werden, die
            festlegen, welche Verwaltungsfunktionen sie ausführen dürfen.
          </p>

          <p className="mt-3">
            Hierfür werden insbesondere interne Benutzer-ID, zugewiesene
            Rollen, zugehörige Berechtigungen und der Status der Rollen
            verarbeitet.
          </p>

          <p className="mt-3">
            Diese Daten dienen ausschließlich der technischen Zugriffskontrolle
            und der Verwaltung der Plattform. Sie werden nicht öffentlich
            angezeigt.
          </p>

          <p className="mt-3">
            Bei einem Opt-out werden sämtliche Rollenzuweisungen des
            betroffenen Nutzers gelöscht.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            10. Cookies und Sitzungsverwaltung
          </h2>

          <p>
            Für die Anmeldung und den Betrieb der Plattform werden technisch
            notwendige Cookies eingesetzt.
          </p>

          <h3 className="mb-2 mt-4 font-semibold">
            wolfiachievements_session
          </h3>

          <p>
            Dieses Cookie enthält ein zufällig generiertes Sitzungstoken und
            dient der Authentifizierung des angemeldeten Nutzers.
          </p>

          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>Gültigkeit: maximal 30 Tage</li>
            <li>HttpOnly: aktiviert</li>
            <li>SameSite: Lax</li>
            <li>Secure: in der Produktivumgebung aktiviert</li>
          </ul>

          <p className="mt-3">
            In der Datenbank wird nicht das ursprüngliche Sitzungstoken,
            sondern ausschließlich dessen SHA-256-Hash gespeichert.
          </p>

          <p className="mt-3">
            Zusätzlich können während des Twitch-Anmeldevorgangs und bei der
            erneuten Teilnahme nach einem Opt-out kurzzeitig technische Cookies
            eingesetzt werden. Diese dienen der Absicherung des jeweiligen
            Vorgangs und sind auf eine Gültigkeit von maximal zehn Minuten
            begrenzt.
          </p>

          <p className="mt-3">
            Beim Logout wird die Sitzung gelöscht und das Sitzungscookie
            entfernt.
          </p>

          <p className="mt-3">
            Abgelaufene Sitzungen werden bei einem erneuten Zugriff erkannt
            und gelöscht. Zusätzlich werden abgelaufene Sitzungen einmal
            täglich automatisch bereinigt.
          </p>

          <p className="mt-3">
            Es werden derzeit keine Analyse- oder Marketing-Tracking-Cookies
            eingesetzt.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            11. Opt-out und Löschung personenbezogener Daten
          </h2>

          <p>
            Die Teilnahme an WolfiAchievements ist freiwillig. Nutzer können
            ihre Teilnahme jederzeit über die dafür vorgesehene Opt-out-Funktion
            beenden.
          </p>

          <p className="mt-3">
            Bei einem Opt-out werden die zugehörigen personenbezogenen Daten
            und Community-Daten gelöscht.
          </p>

          <p className="mt-3">Dies betrifft insbesondere:</p>

          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>Chataktivitäten,</li>
            <li>Achievement-Fortschritte und Freischaltungen,</li>
            <li>gespeicherte Kanalpunkte-Einlösungen,</li>
            <li>Website-Sitzungen,</li>
            <li>zugewiesene Rollen,</li>
            <li>Benutzername und Anzeigename,</li>
            <li>Profilbild und weitere gespeicherte Profilinformationen.</li>
          </ul>

          <p className="mt-3">
            Als minimale Sperrinformation bleiben ausschließlich die Twitch-ID
            und ein Kennzeichen erhalten, das den Opt-out dokumentiert.
            Zusätzlich bleiben technisch erforderliche interne
            Datensatzinformationen erhalten.
          </p>

          <p className="mt-3">
            Diese minimale Speicherung ist erforderlich, um zu verhindern,
            dass die Teilnahme ohne ausdrückliche Zustimmung des Nutzers
            erneut aktiviert wird.
          </p>

          <p className="mt-3">
            Eine erneute Teilnahme ist nur durch eine ausdrückliche Bestätigung
            des Nutzers möglich. Diese kann über die Website erfolgen.
          </p>

          <p className="mt-3">
            Bei einer erneuten Teilnahme werden keine zuvor gelöschten Daten
            wiederhergestellt. Insbesondere werden frühere Achievement-
            Fortschritte und Rollenzuweisungen nicht erneut übernommen.
          </p>

          <p className="mt-3">
            Ein Opt-out wird nicht automatisch aufgehoben.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            12. Empfänger und Dienstleister
          </h2>

          <p>
            Im Rahmen des Betriebs von WolfiAchievements können personenbezogene
            Daten durch folgende technische Dienstleister verarbeitet werden:
          </p>

          <h3 className="mb-2 mt-4 font-semibold">netcup GmbH</h3>

          <p>
            Bereitstellung und Betrieb des Servers, auf dem die Website und
            der Twitch-Bot ausgeführt werden.
          </p>

          <h3 className="mb-2 mt-4 font-semibold">Supabase</h3>

          <p>
            Bereitstellung und Betrieb der PostgreSQL-Datenbank zur Speicherung
            der Plattformdaten.
          </p>

          <p className="mt-3">
            Eine Weitergabe an andere Empfänger erfolgt grundsätzlich nicht,
            sofern keine gesetzliche Verpflichtung besteht oder eine
            Weitergabe im Einzelfall zur Durchsetzung rechtlicher Ansprüche
            erforderlich ist.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            13. Datenübermittlung in Drittländer
          </h2>

          <p>
            Die Datenbank von WolfiAchievements befindet sich in der Region
            eu-west-1 (Irland).
          </p>

          <p className="mt-3">
            Der Serverstandort von netcup wird nach Bereitstellung des Servers
            abschließend ergänzt. Derzeit wird von einem Standort innerhalb
            der Europäischen Union ausgegangen.
          </p>

          <p className="mt-3">
            Eine Verarbeitung durch Support- oder Unterauftragnehmer der
            eingesetzten Dienstleister außerhalb der Europäischen Union
            beziehungsweise des Europäischen Wirtschaftsraums kann nicht
            vollständig ausgeschlossen werden.
          </p>

          <p className="mt-3">
            Vor Veröffentlichung werden die jeweiligen Datenschutzbedingungen,
            Unterauftragnehmer und gegebenenfalls erforderlichen Garantien
            für Drittlandübermittlungen geprüft.
          </p>

          <p className="mt-3">
            Soweit eine Übermittlung personenbezogener Daten in Drittländer
            erfolgt, werden die gesetzlichen Voraussetzungen der Art. 44 ff.
            DSGVO beachtet.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            14. Rechte betroffener Personen
          </h2>

          <p>
            Nutzer haben im Rahmen der gesetzlichen Voraussetzungen
            insbesondere folgende Rechte:
          </p>

          <ul className="mt-3 list-disc space-y-3 pl-6">
            <li>
              <strong>Auskunft (Art. 15 DSGVO):</strong> Recht auf Auskunft
              über die verarbeiteten personenbezogenen Daten.
            </li>
            <li>
              <strong>Berichtigung (Art. 16 DSGVO):</strong> Recht auf
              Berichtigung unrichtiger Daten.
            </li>
            <li>
              <strong>Löschung (Art. 17 DSGVO):</strong> Recht auf Löschung
              personenbezogener Daten.
            </li>
            <li>
              <strong>Einschränkung der Verarbeitung (Art. 18 DSGVO):</strong>{" "}
              Recht auf Einschränkung der Verarbeitung.
            </li>
            <li>
              <strong>Datenübertragbarkeit (Art. 20 DSGVO):</strong> Recht
              auf Erhalt bestimmter bereitgestellter Daten in einem
              strukturierten, gängigen und maschinenlesbaren Format.
            </li>
            <li>
              <strong>Widerspruch (Art. 21 DSGVO):</strong> Recht auf
              Widerspruch gegen Verarbeitungen, die auf Art. 6 Abs. 1 lit. f
              DSGVO beruhen.
            </li>
          </ul>

          <p className="mt-3">
            Soweit eine Verarbeitung auf einer Einwilligung beruht, kann
            diese jederzeit mit Wirkung für die Zukunft widerrufen werden.
          </p>

          <p className="mt-3">
            Für Datenschutzanfragen kann das bevollmächtigte Management von
            Eiswolfth kontaktiert werden. Die Kontaktdaten finden sich im
            offiziellen Impressum:
          </p>

          <p className="mt-3">
            <a
              href="https://rahft.com/talents/eiswolfth/#imprint"
              target="_blank"
              rel="noopener noreferrer"
              className="break-all text-primary underline underline-offset-4 hover:opacity-80"
            >
              Offizielles Impressum von Eiswolfth
            </a>
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            15. Beschwerderecht bei einer Aufsichtsbehörde
          </h2>

          <p>
            Betroffene Personen haben gemäß Art. 77 DSGVO das Recht, sich
            bei einer Datenschutzaufsichtsbehörde zu beschweren.
          </p>

          <p className="mt-3">
            Die Beschwerde kann insbesondere bei der Aufsichtsbehörde des
            gewöhnlichen Aufenthaltsortes, des Arbeitsplatzes oder des
            Ortes des mutmaßlichen Datenschutzverstoßes eingereicht werden.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            16. Automatisierte Verarbeitung und Entscheidungsfindung
          </h2>

          <p>
            WolfiAchievements berechnet Achievement-Fortschritte und Ranglisten
            automatisiert anhand der erfassten Community-Aktivitäten.
          </p>

          <p className="mt-3">
            Diese Berechnungen dienen ausschließlich der Darstellung von
            Community-Aktivitäten und Achievement-Erfolgen.
          </p>

          <p className="mt-3">
            Eine automatisierte Entscheidungsfindung mit rechtlicher Wirkung
            oder einer vergleichbar erheblichen Beeinträchtigung im Sinne
            von Art. 22 DSGVO findet nicht statt.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">
            17. Änderungen dieser Datenschutzerklärung
          </h2>

          <p>
            Diese Datenschutzerklärung kann angepasst werden, wenn sich
            die Plattform, die technische Infrastruktur oder die
            Datenverarbeitung ändern oder wenn gesetzliche Anforderungen
            dies erforderlich machen.
          </p>

          <p className="mt-3">
            Es gilt jeweils die auf der Website veröffentlichte aktuelle
            Fassung.
          </p>
        </section>
      </article>
    </main>
  );
}
