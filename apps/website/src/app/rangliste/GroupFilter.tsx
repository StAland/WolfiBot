"use client";

import { useRouter } from "next/navigation";

type GroupFilterProps = {
  groups: {
    id: string;
    name: string;
  }[];
  selectedGroupId: string;
};

export default function GroupFilter({
  groups,
  selectedGroupId,
}: GroupFilterProps) {
  const router = useRouter();

  function handleChange(value: string) {
    const url = value
      ? `/rangliste?gruppe=${encodeURIComponent(value)}`
      : "/rangliste";

    router.push(url);
  }

  return (
    <select
      name="gruppe"
      value={selectedGroupId}
      onChange={(event) => handleChange(event.target.value)}
      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground sm:min-w-64"
    >
      <option value="">Alle Gruppen</option>

      {groups.map((group) => (
        <option key={group.id} value={group.id}>
          {group.name}
        </option>
      ))}
    </select>
  );
}