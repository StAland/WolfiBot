
import {
  Trophy,
  MessageCircle,
  Clock,
  CalendarDays,
  Snowflake,
  Gamepad2,
} from "lucide-react";

export const users = {
  eiswolfth: {
    displayName: "Eiswolfth",
    role: "Kanalinhaber",
    memberSince: "November 2026",

    stats: [
      { label: "Achievements", value: "128", icon: Trophy },
      { label: "Nachrichten", value: "12.480", icon: MessageCircle },
      { label: "Watchtime", value: "186 Std.", icon: Clock },
      { label: "Besuchte Streams", value: "94", icon: CalendarDays },
    ],

    achievements: [
      {
        name: "Der Gesprächige",
        description: "Schreibe 100 Nachrichten in einem Stream.",
        progress: 72,
        target: 100,
        icon: MessageCircle,
        unlocked: false,
      },
      {
        name: "Stammgast",
        description: "Besuche 25 verschiedene Streams.",
        progress: 25,
        target: 25,
        icon: CalendarDays,
        unlocked: true,
      },
      {
        name: "Eiskalt erwischt",
        description: "Erreiche 5 besondere Eiswolfth-Momente.",
        progress: 5,
        target: 5,
        icon: Snowflake,
        unlocked: true,
      },
      {
        name: "Spieleberater",
        description: "Begleite Eiswolfth bei 10 Spielen.",
        progress: 2,
        target: 10,
        icon: Gamepad2,
        unlocked: false,
      },
    ],
  },

  maxmustermann: {
    displayName: "MaxMustermann",
    role: "Community-Mitglied",
    memberSince: "Januar 2026",

    stats: [
      { label: "Achievements", value: "17", icon: Trophy },
      { label: "Nachrichten", value: "845", icon: MessageCircle },
      { label: "Watchtime", value: "32 Std.", icon: Clock },
      { label: "Besuchte Streams", value: "18", icon: CalendarDays },
    ],

    achievements: [
      {
        name: "Der Gesprächige",
        description: "Schreibe 100 Nachrichten in einem Stream.",
        progress: 45,
        target: 100,
        icon: MessageCircle,
        unlocked: false,
      },
      {
        name: "Stammgast",
        description: "Besuche 25 verschiedene Streams.",
        progress: 18,
        target: 25,
        icon: CalendarDays,
        unlocked: false,
      },
      {
        name: "Eiskalt erwischt",
        description: "Erreiche 5 besondere Eiswolfth-Momente.",
        progress: 2,
        target: 5,
        icon: Snowflake,
        unlocked: false,
      },
      {
        name: "Spieleberater",
        description: "Begleite Eiswolfth bei 10 Spielen.",
        progress: 10,
        target: 10,
        icon: Gamepad2,
        unlocked: true,
      },
    ],
  },
};

// Vorübergehend für die bisherige Profilseite:
export const userStats = users.eiswolfth.stats;
export const achievements = users.eiswolfth.achievements;
