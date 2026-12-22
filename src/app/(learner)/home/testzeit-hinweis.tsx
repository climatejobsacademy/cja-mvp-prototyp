import { FlaskConical } from "lucide-react";

import { datumKurz } from "@/lib/date";

// Hinweis auf die simulierte Testzeit (?now, nie auf Production).

export function TestzeitHinweis({ heute, jetzt }: { heute: string; jetzt: string }) {
  return (
    <p className="-mb-4 inline-flex items-center gap-2 self-start rounded-full bg-brand-tint px-3 py-1 text-[13px] text-ink md:-mb-6">
      <FlaskConical className="size-4 shrink-0 text-brand" aria-hidden="true" />
      Testansicht: simulierte Zeit {datumKurz(heute)}, {jetzt.slice(11, 16)} Uhr
    </p>
  );
}
