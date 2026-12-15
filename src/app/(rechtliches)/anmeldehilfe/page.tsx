import { HILFE } from "@/app/(learner)/hilfe/inhalte";

// Hilfe beim Anmelden (15.12.2026): öffentlich, ohne Login erreichbar (siehe
// PUBLIC_PATHS in lib/supabase/middleware.ts). Die Texte kommen aus der Hilfe-Seite
// (inhalte.tsx), damit es nur eine Fassung zu pflegen gibt.

export const metadata = { title: "Hilfe beim Anmelden" };

const IDS = ["anmelden", "kontakt"];

export default function AnmeldehilfePage() {
  const fragen = HILFE.flatMap((g) => g.fragen).filter((f) => IDS.includes(f.id));
  return (
    <main className="prose mx-auto px-4 py-12">
      <h1>Hilfe beim Anmelden</h1>
      {fragen.map((f) => (
        <section key={f.id}>
          <h2>{f.titel}</h2>
          {f.antwort}
        </section>
      ))}
    </main>
  );
}
