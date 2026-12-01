"use client";

import { useEffect, useState } from "react";

interface LocalDateProps {
  date: string;
}

export default function LocalDate({ date }: LocalDateProps) {
  const [formattedDate, setFormattedDate] = useState<string | null>(null);

  useEffect(() => {
    setFormattedDate(
      new Date(date).toLocaleString("de-DE", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    );
  }, [date]);

  return <>{formattedDate ?? "Datum wird geladen..."}</>;
}
