"use client";

import { Dialog } from "@base-ui/react/dialog";

import { Knopf } from "@/components/lernen/knopf";
import { Text, Titel } from "@/components/lernen/text";

// „Schließen“ sichert Plan und Notizen. Dieses Fenster kommt nur, wenn das
// nicht geht: Eine Zeile ist halb fertig, oder das Speichern klappt nicht.

export type SchliessenGrund = { art: "zeile" } | { art: "fehler"; text: string };

const ZEILE = {
  titel: "Eine Zeile ist noch nicht fertig",
  text: "Da fehlt noch eine Angabe. Ohne sie können wir die Zeile nicht speichern.",
  bleiben: "Zeile fertig machen",
  weg: "Ohne die Zeile schließen",
};
const fehlerText = (text: string) => ({
  titel: "Speichern hat nicht geklappt",
  text: `${text} Wenn du jetzt schließt, fehlt deine letzte Eingabe.`,
  bleiben: "Hier bleiben",
  weg: "Trotzdem schließen",
});

export function SchliessenFenster({ grund, onBleiben, onWeg, onZu }: { grund: SchliessenGrund | null; onBleiben: () => void; onWeg: () => void; onZu: () => void }) {
  const t = grund && (grund.art === "zeile" ? ZEILE : fehlerText(grund.text));
  return (
    <Dialog.Root open={!!grund} onOpenChange={(auf) => !auf && onZu()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/40" />
        <Dialog.Popup
          // „Zeile fertig machen“ führt zum markierten Feld
          finalFocus={() => {
            const feld = document.querySelector<HTMLElement>("table input[aria-invalid]");
            return feld?.offsetParent ? feld : true;
          }}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] flex-col gap-4 overflow-y-auto rounded-t-karte bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink shadow-card outline-hidden md:top-1/2 md:bottom-auto md:max-w-lg md:-translate-y-1/2 md:rounded-karte md:p-7"
        >
          {t && (
            <>
              <Dialog.Title render={<div />}>
                <Titel ebene={2} klein>
                  {t.titel}
                </Titel>
              </Dialog.Title>
              <Dialog.Description render={<div />}>
                <Text>{t.text}</Text>
              </Dialog.Description>
              <Knopf art="haupt" breit onClick={onBleiben}>
                {t.bleiben}
              </Knopf>
              <Knopf art="neben" breit onClick={onWeg}>
                {t.weg}
              </Knopf>
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
