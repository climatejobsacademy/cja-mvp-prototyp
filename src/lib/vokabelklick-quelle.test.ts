// Tests für die Quelle des Vokabelklicks (SR-24, ergänzt 02.12.2026): Wörter
// der Vokabelquelle aus veröffentlichten Warm-ups des Programms. Ohne
// Datenbank, mit erfundenen Wörtern. Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { vokabelnFuerProgramm, type QuellVokabel, type VokabelklickQuelle } from "./vokabelklick-quelle.ts";

const P1 = "cccccccc-cccc-4ccc-8ccc-ccccccccccc1";
const P2 = "cccccccc-cccc-4ccc-8ccc-ccccccccccc2";

const v = (id: string, wort: string, extra: Partial<QuellVokabel> = {}): QuellVokabel => ({
  id,
  programme_id: P1,
  wort,
  erklaerung: `Erklärung ${wort}`,
  beispiel: `Beispiel ${wort}`,
  formen: [],
  bild: null,
  bild_alt: null,
  bild_quelle: null,
  ...extra,
});

function quelle(opt: { warmups?: string[]; zuordnung?: Record<string, string[]>; vokabeln?: QuellVokabel[]; links?: boolean }) {
  const aufrufe: string[] = [];
  const q: VokabelklickQuelle = {
    async veroeffentlichteWarmups() {
      aufrufe.push("warmups");
      return opt.warmups ?? ["w1"];
    },
    async vokabelIdsIn(ids) {
      aufrufe.push("ids");
      return ids.flatMap((w) => (opt.zuordnung ?? { w1: ["v1", "v2"] })[w] ?? []);
    },
    async vokabeln(ids) {
      aufrufe.push("vokabeln");
      return (opt.vokabeln ?? [v("v1", "die Spule"), v("v2", "der Anker")]).filter((x) => ids.includes(x.id));
    },
    async signierteLinks(pfade) {
      aufrufe.push("links");
      return new Map(opt.links === false ? [] : pfade.map((p) => [p, `https://signiert/${p}`]));
    },
  };
  return { q, aufrufe };
}

test("SR-24 Vokabelquelle: Wörter aus veröffentlichten Warm-ups des Programms, nach Wort sortiert, mit Formen", async () => {
  const { q } = quelle({ vokabeln: [v("v1", "die Spule", { formen: ["Spulen"] }), v("v2", "der Anker")] });
  const liste = await vokabelnFuerProgramm({ schalterAn: true, programmeId: P1 }, q);
  assert.deepEqual(liste.map((x: { wort: string }) => x.wort), ["der Anker", "die Spule"]);
  assert.deepEqual(liste[1].formen, ["Spulen"]);
  assert.equal(liste[0].id, "v2");
});

test("SR-24 Vokabelquelle: Schalter aus oder ohne Programm -> leer, ohne Abfrage", async () => {
  const { q, aufrufe } = quelle({});
  assert.deepEqual(await vokabelnFuerProgramm({ schalterAn: false, programmeId: P1 }, q), []);
  assert.deepEqual(await vokabelnFuerProgramm({ schalterAn: true, programmeId: null }, q), []);
  assert.equal(aufrufe.length, 0);
});

test("SR-24 Vokabelquelle: ohne veröffentlichtes Warm-up keine Markierung", async () => {
  const { q, aufrufe } = quelle({ warmups: [] });
  assert.deepEqual(await vokabelnFuerProgramm({ schalterAn: true, programmeId: P1 }, q), []);
  assert.deepEqual(aufrufe, ["warmups"]);
});

test("SR-24 Vokabelquelle: Wörter anderer Programme und ohne veröffentlichtes Warm-up fallen weg", async () => {
  const { q } = quelle({
    zuordnung: { w1: ["v1"] },
    vokabeln: [v("v1", "die Spule"), v("v2", "der Anker"), v("v3", "das Fremdwort", { programme_id: P2 })],
  });
  const liste = await vokabelnFuerProgramm({ schalterAn: true, programmeId: P1 }, q);
  assert.deepEqual(liste.map((x: { id: string }) => x.id), ["v1"]);
});

test("SR-24 Vokabelquelle: dasselbe Wort in zwei Warm-ups nur einmal", async () => {
  const { q } = quelle({ warmups: ["w1", "w2"], zuordnung: { w1: ["v1"], w2: ["v1", "v2"] } });
  const liste = await vokabelnFuerProgramm({ schalterAn: true, programmeId: P1 }, q);
  assert.equal(liste.length, 2);
});

test("SR-24 Vokabelquelle: Bild mit signiertem Link aus vokabeln/<programm>/, ohne Link kein Bild", async () => {
  const mitBild = [v("v1", "die Spule", { bild: "spule.png", bild_alt: "Eine Spule", bild_quelle: "Foto: X, CC BY-SA 4.0" })];
  const ok = await vokabelnFuerProgramm({ schalterAn: true, programmeId: P1 }, quelle({ zuordnung: { w1: ["v1"] }, vokabeln: mitBild }).q);
  assert.equal(ok[0].bildUrl, `https://signiert/vokabeln/${P1}/spule.png`);
  assert.equal(ok[0].bildAlt, "Eine Spule");
  assert.equal(ok[0].bildQuelle, "Foto: X, CC BY-SA 4.0");
  const ohne = await vokabelnFuerProgramm(
    { schalterAn: true, programmeId: P1 },
    quelle({ zuordnung: { w1: ["v1"] }, vokabeln: mitBild, links: false }).q
  );
  assert.equal(ohne[0].bildUrl, null);
  assert.equal(ohne[0].bildAlt, null);
  assert.equal(ohne[0].bildQuelle, null);
});
