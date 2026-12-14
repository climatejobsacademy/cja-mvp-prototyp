// Tests für YouTube-Videos in Lektionen (SR-102). Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { ausschnittText, einbettAdresse, endSekunden, istShort, startSekunden, youtubeId } from "./youtube.ts";

const ID = "dQw4w9WgXcQ";

test("SR-102: YouTube: Kennung aus den üblichen Adressen", () => {
  for (const url of [
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}&t=42`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}?si=abc`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
  ]) {
    assert.equal(youtubeId(url), ID, url);
  }
});

test("SR-102: YouTube: keine Kennung bei fremden Seiten, http, Kanälen oder kaputten Adressen", () => {
  for (const url of [
    `http://www.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com.evil.example/watch?v=${ID}`,
    "https://www.youtube.com/@kanal",
    "https://www.youtube.com/watch?v=zu-kurz",
    "https://example.com/video.mp4",
    "kein link",
    "",
    null,
  ]) {
    assert.equal(youtubeId(url), null, String(url));
  }
});

test("SR-102: YouTube: Startzeit aus t oder start", () => {
  assert.equal(startSekunden(`https://youtu.be/${ID}?t=90`), 90);
  assert.equal(startSekunden(`https://youtu.be/${ID}?t=1m30s`), 90);
  assert.equal(startSekunden(`https://www.youtube.com/watch?v=${ID}&start=12`), 12);
  assert.equal(startSekunden(`https://youtu.be/${ID}`), null);
  assert.equal(startSekunden(`https://youtu.be/${ID}?t=abc`), null);
});

test("SR-102: YouTube: Player nur über youtube-nocookie, Untertitel an, deutsch, ohne fremde Vorschläge", () => {
  const url = new URL(einbettAdresse(ID, 90));
  assert.equal(url.origin, "https://www.youtube-nocookie.com");
  assert.equal(url.pathname, `/embed/${ID}`);
  assert.equal(url.searchParams.get("cc_load_policy"), "1");
  assert.equal(url.searchParams.get("cc_lang_pref"), "de");
  assert.equal(url.searchParams.get("rel"), "0");
  assert.equal(url.searchParams.get("start"), "90");
  assert.equal(new URL(einbettAdresse(ID)).searchParams.get("start"), null);
});

test("SR-102: YouTube: Endzeit aus end, nur nach dem Start (ergänzt 02.12.2026)", () => {
  assert.equal(endSekunden(`https://www.youtube.com/watch?v=${ID}&start=73&end=167`), 167);
  assert.equal(endSekunden(`https://youtu.be/${ID}?t=1m13s&end=2m47s`), 167);
  assert.equal(endSekunden(`https://youtu.be/${ID}?end=30`), 30);
  assert.equal(endSekunden(`https://youtu.be/${ID}?start=90&end=60`), null);
  assert.equal(endSekunden(`https://youtu.be/${ID}?start=90&end=90`), null);
  assert.equal(endSekunden(`https://youtu.be/${ID}?end=abc`), null);
  assert.equal(endSekunden(`https://youtu.be/${ID}?t=90`), null);
});

test("SR-102: YouTube: Hinweis „Ausschnitt m:ss–m:ss“ nur mit gültiger Endzeit", () => {
  assert.equal(ausschnittText(`https://www.youtube.com/watch?v=${ID}&start=73&end=167`), "Ausschnitt 1:13–2:47");
  assert.equal(ausschnittText(`https://youtu.be/${ID}?end=45`), "Ausschnitt 0:00–0:45");
  assert.equal(ausschnittText(`https://youtu.be/${ID}?start=3600&end=3725`), "Ausschnitt 1:00:00–1:02:05");
  assert.equal(ausschnittText(`https://youtu.be/${ID}?start=90&end=60`), null);
  assert.equal(ausschnittText(`https://youtu.be/${ID}?t=90`), null);
});

test("SR-102: YouTube: Player-Adresse mit Endzeit nur, wenn sie nach dem Start liegt", () => {
  assert.equal(new URL(einbettAdresse(ID, 73, 167)).searchParams.get("end"), "167");
  assert.equal(new URL(einbettAdresse(ID, null, 45)).searchParams.get("end"), "45");
  assert.equal(new URL(einbettAdresse(ID, 90, 60)).searchParams.get("end"), null);
  assert.equal(new URL(einbettAdresse(ID, 90)).searchParams.get("end"), null);
});

test("istShort: nur Adressen youtube.com/shorts/<id>", () => {
  assert.equal(istShort("https://www.youtube.com/shorts/vMu6DmfKHTs"), true);
  assert.equal(istShort("https://youtube.com/shorts/vMu6DmfKHTs?feature=share"), true);
  assert.equal(istShort("https://www.youtube.com/watch?v=vMu6DmfKHTs"), false);
  assert.equal(istShort("https://youtu.be/vMu6DmfKHTs"), false);
  assert.equal(istShort("https://example.com/shorts/vMu6DmfKHTs"), false);
  assert.equal(istShort(null), false);
});
