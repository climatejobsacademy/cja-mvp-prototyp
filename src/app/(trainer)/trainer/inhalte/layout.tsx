import { notFound } from "next/navigation";

import { getRahmenStand } from "@/lib/queries/trainer-rahmen";
import { siehtPraxis } from "@/lib/trainer-navigation";

import { RahmenMitLeiste } from "../rahmen-mit-leiste";

// „Inhalte“ (SR-122): nur mit Praxistag oder als AfCJ admin.
export default async function InhalteLayout({ children }: { children: React.ReactNode }) {
  if (!siehtPraxis(await getRahmenStand())) notFound();
  return (
    <RahmenMitLeiste bereich="inhalte" name="Inhalte">
      {children}
    </RahmenMitLeiste>
  );
}
