"use client";

import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";

import { markLessonComplete } from "./actions";

export function MarkCompleteButton({ lessonId, done }: { lessonId: string; done: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (done) return null;

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() =>
          startTransition(async () => {
            const result = await markLessonComplete(lessonId);
            if (!result.ok) setError(result.error);
          })
        }
        disabled={pending}
        className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand/90 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
      >
        <CheckCircle2 className="size-[18px]" aria-hidden="true" />
        {pending ? "Wird gespeichert …" : "Als erledigt markieren"}
      </button>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
