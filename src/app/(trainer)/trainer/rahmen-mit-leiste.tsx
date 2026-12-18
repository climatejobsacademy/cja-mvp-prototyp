import { getRahmenStand } from "@/lib/queries/trainer-rahmen";
import { leistenGruppen, type Bereich } from "@/lib/trainer-navigation";

import { BereichLeiste } from "./bereich-leiste";

// Seitenrahmen für „Lernende“ und „Inhalte“ (SR-122): Leiste links, Inhalt rechts.
export async function RahmenMitLeiste({ bereich, name, children }: { bereich: Bereich; name: string; children: React.ReactNode }) {
  const stand = await getRahmenStand();
  const gruppen = leistenGruppen(bereich, stand);
  return (
    <div className="flex flex-col gap-5 md:flex-row md:gap-8">
      {gruppen.length > 0 && <BereichLeiste name={name} gruppen={gruppen} />}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
