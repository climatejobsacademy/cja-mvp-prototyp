// YouTube-Videos in Lektionen (SR-102; Asana-Karte „YouTube-Videos in
// Lektionen einbettbar machen“). Ein Link-Eintrag an der Lektion
// (lesson_resource, typ link) mit einer YouTube-Adresse wird als Video
// gezeigt statt als Link. Reine Funktionen, getestet in src/lib/youtube.test.ts.
//
// Datenschutz: eingebettet wird nur über youtube-nocookie.com, und erst nach
// einem Klick (Zwei-Klick-Lösung); vorher wird nichts von YouTube geladen,
// auch kein Vorschaubild.

const ID = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "www.youtube-nocookie.com", "youtube-nocookie.com"]);

/** Video-Kennung aus einer YouTube-Adresse (watch, youtu.be, embed, shorts, live), sonst null. Nur https. */
export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || !HOSTS.has(u.hostname.toLowerCase())) return null;
  const teile = u.pathname.split("/").filter(Boolean);
  let id: string | null = null;
  if (u.hostname.toLowerCase() === "youtu.be") id = teile[0] ?? null;
  else if (teile[0] === "watch") id = u.searchParams.get("v");
  else if (["embed", "shorts", "live", "v"].includes(teile[0] ?? "")) id = teile[1] ?? null;
  return id && ID.test(id) ? id : null;
}

/** Sekunden aus einem Zeitwert wie 90, 90s, 1m30s oder 1h2m3s; sonst null (auch bei 0). */
function sekunden(roh: string | null): number | null {
  if (!roh) return null;
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(roh);
  if (!m || (!m[1] && !m[2] && !m[3])) return null;
  const s = Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
  return s > 0 ? s : null;
}

function adresse(url: string): URL | null {
  try {
    return new URL(url.trim());
  } catch {
    return null;
  }
}

/** Startzeit in Sekunden aus „t“ oder „start“ (z. B. 90, 90s, 1m30s), sonst null. */
/**
 * Hochkant-Video (YouTube Short): Adresse youtube.com/shorts/<id>. Der Import
 * speichert Shorts in dieser Form (oEmbed-Format hochkant), die Lektion zeigt
 * sie dann im Hochformat statt mit schwarzen Rändern im 16:9-Player.
 */
export function istShort(url: string | null | undefined): boolean {
  if (!youtubeId(url)) return false;
  return new URL(url!.trim()).pathname.split("/").filter(Boolean)[0] === "shorts";
}

export function startSekunden(url: string): number | null {
  const u = adresse(url);
  return u ? sekunden(u.searchParams.get("t") ?? u.searchParams.get("start")) : null;
}

/**
 * Endzeit in Sekunden aus „end“ (gleiche Schreibweisen wie die Startzeit),
 * nur wenn sie nach dem Start liegt (ohne Start: nach 0); sonst null, und
 * das Video läuft wie bisher (SR-102, ergänzt 02.12.2026).
 */
export function endSekunden(url: string): number | null {
  const u = adresse(url);
  if (!u) return null;
  const ende = sekunden(u.searchParams.get("end"));
  if (ende === null) return null;
  return ende > (startSekunden(url) ?? 0) ? ende : null;
}

/** Zeit als m:ss, ab einer Stunde h:mm:ss. */
export function zeitText(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sek = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sek}` : `${m}:${sek}`;
}

/** Hinweis „Ausschnitt 1:13–2:47“, wenn der Link eine gültige Endzeit hat; sonst null. */
export function ausschnittText(url: string): string | null {
  const ende = endSekunden(url);
  if (ende === null) return null;
  return `Ausschnitt ${zeitText(startSekunden(url) ?? 0)}–${zeitText(ende)}`;
}

/**
 * Adresse für den Player (youtube-nocookie): Untertitel an, deutsch bevorzugt,
 * keine Vorschläge fremder Kanäle am Ende, optional mit Start- und Endzeit.
 * Autoplay, weil das Laden schon ein bewusster Klick war.
 */
export function einbettAdresse(id: string, start: number | null = null, ende: number | null = null): string {
  const p = new URLSearchParams({ cc_load_policy: "1", cc_lang_pref: "de", hl: "de", rel: "0", autoplay: "1" });
  if (start) p.set("start", String(start));
  if (ende && ende > (start ?? 0)) p.set("end", String(ende));
  return `https://www.youtube-nocookie.com/embed/${id}?${p.toString()}`;
}
