"use client";

import { useActionState, useState } from "react";
import { CircleAlert, Mail, MailCheck } from "lucide-react";

import { sendMagicLink } from "./actions";

type State = { ok: boolean; error?: string } | null;

const FOKUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
// Button-Varianten laut Handoff 2a ("genau drei Varianten"), seit 07.12.2026
// im Knopfstil der Plattform (Lila, rund), damit Login und App aus einem Guss sind.
const PRIMAER = `inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50 ${FOKUS}`;
const SEKUNDAER = `inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-white px-5 text-[15px] font-semibold text-ink hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-50 ${FOKUS}`;
const TERTIAER = `inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold text-ink-muted hover:bg-subtle hover:text-ink ${FOKUS}`;

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => sendMagicLink(formData),
    null
  );
  // "Andere E-Mail-Adresse": diese Rückmeldung ausblenden, Formular wieder zeigen.
  const [ausgeblendet, setAusgeblendet] = useState<State>(null);

  if (state?.ok && state !== ausgeblendet) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-karte border border-border p-5 text-center" role="status">
        <span className="flex size-10 items-center justify-center rounded-full bg-brand-tint">
          <MailCheck className="size-5 text-brand" aria-hidden="true" />
        </span>
        {/* K3: neutral, keine Aussage darüber, ob die Adresse registriert ist. */}
        <p className="text-[15px] font-semibold text-ink">Prüfe dein Postfach</p>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <form action={formAction} className="contents">
            <input type="hidden" name="email" value={email} />
            <button type="submit" disabled={pending} className={`${SEKUNDAER} w-full sm:w-auto`}>
              {pending ? "Wird verschickt …" : "Erneut senden"}
            </button>
          </form>
          <button type="button" onClick={() => setAusgeblendet(state)} className={TERTIAER}>
            Andere E-Mail-Adresse
          </button>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium text-ink">
          E-Mail-Adresse
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@beispiel.de"
          aria-describedby={state?.error ? "email-fehler" : undefined}
          aria-invalid={state?.error ? true : undefined}
          className={`h-11 rounded-zeile border border-border bg-white px-4 text-[15px] text-ink placeholder:text-muted-foreground aria-invalid:border-2 aria-invalid:border-coral ${FOKUS}`}
        />
        {/* Nur noch die Pflichtfeld-Prüfung -- kein Fehler zur Adresse selbst (K3). */}
        {state?.error && (
          <p id="email-fehler" className="flex items-center gap-1.5 text-sm text-ink" role="alert">
            <CircleAlert className="size-4 shrink-0 text-coral" aria-hidden="true" />
            {state.error}
          </p>
        )}
      </div>
      <button type="submit" disabled={pending} className={PRIMAER}>
        <Mail className="size-[18px]" aria-hidden="true" />
        {pending ? "Wird verschickt …" : "Anmeldelink anfordern"}
      </button>
    </form>
  );
}
