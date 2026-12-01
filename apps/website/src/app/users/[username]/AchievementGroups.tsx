"use client";

import { useState } from "react";
import { Trophy, Star, Lock, ChevronDown, ChevronUp } from "lucide-react";

type Achievement = {
  id: string;
  name: string;
  description: string;
  target: number;
  progress: number;
  unlocked: boolean;
};

type AchievementGroup = {
  id: string;
  name: string;
  description: string | null;
  achievements: Achievement[];
};

export default function AchievementGroups({
  groups,
}: {
  groups: AchievementGroup[];
}) {
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);

  function toggleGroup(id: string) {
    setExpandedGroups((current) =>
      current.includes(id)
        ? current.filter((groupId) => groupId !== id)
        : [...current, id]
    );
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => {
        const isExpanded = expandedGroups.includes(group.id);

        const unlockedAchievements = group.achievements.filter(
          (achievement) => achievement.unlocked
        );

        const currentAchievement =
            unlockedAchievements[unlockedAchievements.length - 1] ??
            group.achievements[0] ??
            null;

        const nextAchievement = group.achievements.find(
          (achievement) => !achievement.unlocked
        );

        const percentage = nextAchievement
          ? Math.min(
              100,
              Math.round(
                (nextAchievement.progress / nextAchievement.target) * 100
              )
            )
          : 100;

        return (
          <section
            key={group.id}
            className="overflow-hidden rounded-2xl border border-border bg-surface text-foreground"
          >
            <button
              type="button"
              onClick={() => toggleGroup(group.id)}
              aria-expanded={isExpanded}
              className="flex w-full items-center justify-between gap-4 p-5 text-left transition hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
            >
              <div className="flex min-w-0 items-center gap-4">
                <div className="rounded-xl border border-primary/40 bg-primary/10 p-3 text-primary">
                  <Trophy size={24} />
                </div>

                <div className="min-w-0">
                  <h3 className="font-bold">{group.name}</h3>

                  {group.description && (
                    <p className="mt-1 text-sm text-muted">
                      {group.description}
                    </p>
                  )}

                  <p className="mt-2 text-xs text-muted">
                    {unlockedAchievements.length} von{" "}
                    {group.achievements.length} freigeschaltet
                  </p>
                </div>
              </div>

              {isExpanded ? (
                <ChevronUp className="shrink-0 text-primary" />
              ) : (
                <ChevronDown className="shrink-0 text-primary" />
              )}
            </button>

            {!isExpanded && currentAchievement && (
              <div className="border-t border-border px-5 pb-5 pt-4">
                <div className="flex items-start gap-3">
                  <Star
                    className={
                      currentAchievement.unlocked
                        ? "mt-0.5 shrink-0 text-success"
                        : "mt-0.5 shrink-0 text-muted"
                    }
                    size={20}
                  />

                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {currentAchievement.name}
                    </p>

                    <p className="mt-1 text-sm text-muted">
                      {currentAchievement.description}
                    </p>
                  </div>
                </div>

                {nextAchievement && (
                  <div className="mt-4">
                    <div className="mb-2 flex justify-between gap-2 text-xs text-muted">
                      <span>
                        Nächstes Ziel: {nextAchievement.name}
                      </span>
                      <span>
                        {nextAchievement.progress} /{" "}
                        {nextAchievement.target}
                      </span>
                    </div>

                    <div
                      role="progressbar"
                      aria-label={`Fortschritt für ${nextAchievement.name}`}
                      aria-valuenow={percentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-2 overflow-hidden rounded-full border border-border bg-surface-elevated"
                    >
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {isExpanded && (
              <div className="space-y-3 border-t border-border p-5">
                {group.achievements.map((achievement) => {
                  const achievementPercentage =
                  achievement.target > 0
                    ? Math.min(
                        100,
                        Math.max(
                          0,
                          Math.round(
                            (achievement.progress / achievement.target) * 100
                          )
                        )
                      )
                    : 0;

                  return (
                    <div
                      key={achievement.id}
                      className={`rounded-xl border p-4 ${
                        achievement.unlocked
                          ? "border-success/50 bg-success/10"
                          : "border-border bg-surface-elevated"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`rounded-lg border p-2 ${
                            achievement.unlocked
                              ? "border-success/40 bg-success/10 text-success"
                              : "border-border bg-surface text-muted"
                          }`}
                        >
                          {achievement.unlocked ? (
                            <Star size={20} />
                          ) : (
                            <Lock size={20} />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className="font-semibold">
                            {achievement.name}
                          </h4>

                          <p className="mt-1 text-sm text-muted">
                            {achievement.description}
                          </p>

                          <div className="mt-3">
                            <div className="mb-2 flex justify-between text-xs text-muted">
                              <span>
                                {achievement.progress} /{" "}
                                {achievement.target}
                              </span>
                              <span>{achievementPercentage}%</span>
                            </div>

                            <div
                              role="progressbar"
                              aria-label={`Fortschritt für ${achievement.name}`}
                              aria-valuenow={achievementPercentage}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              className="h-2 overflow-hidden rounded-full border border-border bg-surface"
                            >
                              <div
                                className="h-full rounded-full bg-primary"
                                style={{
                                  width: `${achievementPercentage}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}