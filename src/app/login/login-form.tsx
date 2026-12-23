"use client";

import { useActionState, useState } from "react";
import { CircleAlert, Mail, MailCheck } from "lucide-react";

import { Knopf } from "@/components/lernen/knopf";

import { sendMagicLink } from "./actions";

type State = { ok: boolean; error?: string } | null;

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
        <p className="text-[19px] font-bold text-ink">Prüfe dein Postfach</p>
        <div className="flex w-full flex-col items-center gap-2">
          <form action={formAction} className="contents">
            <input type="hidden" name="email" value={email} />
            <Knopf type="submit" art="neben" breit disabled={pending}>
              {pending ? "Wird verschickt …" : "Erneut senden"}
            </Knopf>
          </form>
          <Knopf art="text" onClick={() => setAusgeblendet(state)}>
            Andere E-Mail-Adresse
          </Knopf>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-[17px] font-semibold text-ink">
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
          className="h-12 rounded-zeile border-[1.5px] border-control bg-white px-4 text-[17px] text-ink outline-none placeholder:text-ink-muted focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 aria-invalid:border-2 aria-invalid:border-coral-text"
        />
        {/* Nur noch die Pflichtfeld-Prüfung -- kein Fehler zur Adresse selbst (K3). */}
        {state?.error && (
          <p id="email-fehler" className="flex items-center gap-1.5 text-[16px] text-ink" role="alert">
            <CircleAlert className="size-5 shrink-0 text-coral-text" aria-hidden="true" />
            {state.error}
          </p>
        )}
      </div>
      <Knopf type="submit" art="haupt" breit disabled={pending}>
        <Mail aria-hidden="true" />
        {pending ? "Wird verschickt …" : "Anmeldelink anfordern"}
      </Knopf>
    </form>
  );
}
