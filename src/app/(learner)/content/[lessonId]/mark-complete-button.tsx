"use client";

import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";

import { Knopf } from "@/components/lernen/knopf";

import { markLessonComplete } from "./actions";

export function MarkCompleteButton({
  lessonId,
  done,
  haupt = false,
}: {
  lessonId: string;
  done: boolean;
  /** In der Hauptkarte: volle Breite */
  haupt?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (done) return null;

  const speichern = () =>
    startTransition(async () => {
      const result = await markLessonComplete(lessonId);
      if (!result.ok) setError(result.error);
    });

  return (
    <div className="flex flex-col gap-2">
      <Knopf art="haupt" breit={haupt} className={haupt ? undefined : "self-start"} onClick={speichern} disabled={pending}>
        <CheckCircle2 aria-hidden="true" />
        {pending ? "Wird gespeichert …" : "Als erledigt markieren"}
      </Knopf>
      {error && (
        <p className="text-[16px] font-bold" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
