"use client";

import { useEffect } from "react";

import { useChatStandMelden, type ChatStand } from "@/components/lernhilfen/chat-hinweis-kontext";

/** Meldet der Vorschau einen erfundenen Stand, so wie sonst das Chat-Fenster. */
export function BeispielStand({ stand }: { stand: ChatStand }) {
  const melden = useChatStandMelden();
  useEffect(() => melden?.(stand), [melden, stand]);
  return null;
}
