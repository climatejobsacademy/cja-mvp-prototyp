import { LiveTagSeite } from "../../live-tag-seite";

export default async function AnwesenheitSeite({ searchParams }: { searchParams: Promise<{ datum?: string; now?: string }> }) {
  const { datum, now } = await searchParams;
  return <LiveTagSeite art="anwesenheit" datumParam={datum} now={now} />;
}
