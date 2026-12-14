// Tests für das Flashcard-Warm-up (SR-84, ergänzt 02.12.2026): Seite laden,
// Einstiege, Vorrang vor der Fachsprache-Einheit alter Form. Ohne Datenbank,
// mit erfundenen Wörtern. Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  kartenText,
  ladeWarmupSeite,
  vokabelBildPfad,
  warmupHref,
  warmupsFuerLektionen,
  type KartenZeile,
  type WarmupListeQuelle,
  type WarmupQuelle,
  type WarmupZeile,
  // @ts-expect-error TS5097: .ts-Endung für node:test nötig
} from "./warmup-laden.ts";
import {
  einstiegeJeTag,
  einstiegeZusammen,
  warmupsJeTag,
  type EinstiegEintrag,
  type EinstiegTheorie,
  type TagMitTerminen,
  // @ts-expect-error TS5097: .ts-Endung für node:test nötig
} from "./fachsprache-einstiege.ts";

const W1 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1";
const L1 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const L2 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2";
const P = "cccccccc-cccc-4ccc-8ccc-ccccccccccc1";

const karte = (reihenfolge: number, wort: string, bild: string | null = null): KartenZeile => ({
  reihenfolge,
  programme_id: P,
  wort,
  erklaerung: `Erklärung ${wort}`,
  beispiel: `Beispiel ${wort}`,
  bild,
  bild_alt: bild ? `Bild ${wort}` : null,
  bild_quelle: bild ? `Quelle ${wort}` : null,
});

function seitenQuelle(opt: { zeile?: WarmupZeile | null; karten?: KartenZeile[]; admin?: boolean; links?: string[] }) {
  const aufrufe: string[] = [];
  const q: WarmupQuelle = {
    async warmup() {
      aufrufe.push("warmup");
      return opt.zeile === undefined ? { id: W1, lesson_id: L1, status: "veroeffentlicht", lektion: "Lektion A" } : opt.zeile;
    },
    async karten() {
      aufrufe.push("karten");
      return opt.karten ?? [karte(2, "zwei"), karte(1, "eins", "bild.png")];
    },
    async istAfcjAdmin() {
      aufrufe.push("admin");
      return opt.admin ?? false;
    },
    async signierteLinks(pfade) {
      aufrufe.push("links");
      return new Map(pfade.filter((p) => (opt.links ?? pfade).includes(p)).map((p) => [p, `https://signiert/${p}`]));
    },
  };
  return { q, aufrufe };
}

test("SR-84 Warm-up-Seite: Karten in der Reihenfolge, Bild mit signiertem Link aus vokabeln/<programm>/", async () => {
  const { q } = seitenQuelle({});
  const e = await ladeWarmupSeite({ schalterAn: true, warmupId: W1 }, q);
  assert.equal(e.art, "ok");
  if (e.art !== "ok") return;
  assert.deepEqual(e.warmup.karten.map((k: { wort: string }) => k.wort), ["eins", "zwei"]);
  assert.deepEqual(e.warmup.karten[0].bild, { url: `https://signiert/vokabeln/${P}/bild.png`, alt: "Bild eins", quelle: "Quelle eins" });
  assert.equal(e.warmup.karten[1].bild, null);
  assert.equal(e.warmup.entwurf, false);
  assert.equal(e.warmup.lektion, "Lektion A");
  assert.equal(vokabelBildPfad(P, "x.png"), `vokabeln/${P}/x.png`);
});

test("SR-84 Warm-up-Seite: Schalter aus oder ungültige Id -> 404 ohne Abfrage", async () => {
  const { q, aufrufe } = seitenQuelle({});
  assert.equal((await ladeWarmupSeite({ schalterAn: false, warmupId: W1 }, q)).art, "nicht_gefunden");
  assert.equal((await ladeWarmupSeite({ schalterAn: true, warmupId: "../x" }, q)).art, "nicht_gefunden");
  assert.equal(aufrufe.length, 0);
});

test("SR-84 Warm-up-Seite: nicht lesbar (RLS) -> 404", async () => {
  const { q } = seitenQuelle({ zeile: null });
  assert.equal((await ladeWarmupSeite({ schalterAn: true, warmupId: W1 }, q)).art, "nicht_gefunden");
});

test("SR-84 Warm-up-Seite: Entwurf nur für AfCJ admin, mit Banner", async () => {
  const entwurf = { id: W1, lesson_id: L1, status: "entwurf", lektion: null };
  assert.equal((await ladeWarmupSeite({ schalterAn: true, warmupId: W1 }, seitenQuelle({ zeile: entwurf }).q)).art, "nicht_gefunden");
  const admin = await ladeWarmupSeite({ schalterAn: true, warmupId: W1 }, seitenQuelle({ zeile: entwurf, admin: true }).q);
  assert.equal(admin.art === "ok" && admin.warmup.entwurf, true);
});

test("SR-84 Warm-up-Seite: ohne Karten 404; fehlendes Bild wird gezählt, Karte bleibt", async () => {
  assert.equal((await ladeWarmupSeite({ schalterAn: true, warmupId: W1 }, seitenQuelle({ karten: [] }).q)).art, "nicht_gefunden");
  const e = await ladeWarmupSeite({ schalterAn: true, warmupId: W1 }, seitenQuelle({ links: [] }).q);
  assert.equal(e.art === "ok" && e.warmup.bilderOhneLink, 1);
  assert.equal(e.art === "ok" && e.warmup.karten[0].bild, null);
});

function listeQuelle(zeilen: { id: string; lesson_id: string; status: string }[], zahl: Record<string, number>) {
  const aufrufe: string[] = [];
  const q: WarmupListeQuelle = {
    async fuerLektionen(ids) {
      aufrufe.push("warmups");
      return zeilen.filter((z) => ids.includes(z.lesson_id));
    },
    async kartenzahl() {
      return new Map(Object.entries(zahl));
    },
    async lektionsnamen(ids) {
      return new Map(ids.map((i) => [i, `Name ${i.slice(-1)}`]));
    },
  };
  return { q, aufrufe };
}

test("SR-84 Warm-up-Einstiege: nur veröffentlicht und mit Karten; Schalter aus fragt nicht", async () => {
  const { q, aufrufe } = listeQuelle(
    [
      { id: "w1", lesson_id: L1, status: "veroeffentlicht" },
      { id: "w2", lesson_id: L2, status: "entwurf" },
    ],
    { w1: 8, w2: 3 }
  );
  const karte = await warmupsFuerLektionen({ schalterAn: true, lessonIds: [L1, L2] }, q);
  assert.deepEqual([...karte.values()], [{ warmupId: "w1", lessonId: L1, titel: "Name 1", karten: 8 }]);
  const aus = await warmupsFuerLektionen({ schalterAn: false, lessonIds: [L1] }, q);
  assert.equal(aus.size, 0);
  assert.equal(aufrufe.length, 1);
  const leer = await warmupsFuerLektionen({ schalterAn: true, lessonIds: [L1] }, listeQuelle([{ id: "w1", lesson_id: L1, status: "veroeffentlicht" }], {}).q);
  assert.equal(leer.size, 0);
});

const live = (lessonId: string, start = "09:00:00"): EinstiegTheorie => ({ art: "live", lessonId, liveSession: { start } });
const tag = (datum: string, ...theorie: EinstiegTheorie[]): TagMitTerminen => ({ datum, theorie });

test("SR-84 Warm-up-Einstiege: Link, Kartenzahl, Haken nur wenn erledigt", () => {
  const tage = [tag("2026-12-07", live(L1))];
  const warmups = new Map([[L1, { warmupId: "w1", lessonId: L1, titel: "Name 1", karten: 8 }]]);
  const offen = warmupsJeTag(tage, warmups, "stundenplan").get("2026-12-07")![0];
  assert.equal(offen.art, "warmup");
  assert.equal(offen.href, "/fachsprache/warmup/w1?von=stundenplan&datum=2026-12-07");
  assert.equal(offen.karten, 8);
  assert.equal(offen.dauerMinuten, null);
  assert.equal(offen.erledigt, false);
  assert.equal(warmupsJeTag(tage, warmups, "home", new Set(["w1"])).get("2026-12-07")![0].erledigt, true);
  assert.equal(warmupHref("w1", "home", "2026-12-07"), "/fachsprache/warmup/w1");
  assert.equal(warmupHref("w1", "stundenplan", "//evil"), "/fachsprache/warmup/w1?von=stundenplan");
});

test("SR-84 Warm-up-Einstiege: Tag mit Warm-up zeigt keine Einheit alter Form, andere Tage schon", () => {
  const tage = [tag("2026-12-07", live(L1), live(L2, "13:00:00")), tag("2026-12-08", live(L2))];
  const einheiten = einstiegeJeTag(
    tage,
    new Map([[L2, { einheitId: "e2", lessonId: L2, titel: "Alt", href: "/fachsprache/e2" }]])
  );
  const warmups = warmupsJeTag(tage, new Map([[L1, { warmupId: "w1", lessonId: L1, titel: "Neu", karten: 5 }]]));
  const zusammen = einstiegeZusammen(einheiten, warmups);
  const ids = (d: string) => zusammen.get(d)?.map((e: EinstiegEintrag) => `${e.art}:${e.einheitId}`);
  assert.deepEqual(ids("2026-12-07"), ["warmup:w1"]);
  assert.deepEqual(ids("2026-12-08"), ["einheit:e2"]);
  assert.deepEqual([...zusammen.keys()], ["2026-12-07", "2026-12-08"]);
});

test("SR-84 Warm-up: Kartenzahl als Text", () => {
  assert.equal(kartenText(1), "1 Karte");
  assert.equal(kartenText(8), "8 Karten");
});
