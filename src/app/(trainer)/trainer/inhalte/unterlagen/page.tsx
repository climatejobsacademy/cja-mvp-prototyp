import { LiveTagSeite } from "../../live-tag-seite";

export default async function UnterlagenSeite({ searchParams }: { searchParams: Promise<{ datum?: string; now?: string }> }) {
  const { datum, now } = await searchParams;
  return <LiveTagSeite art="unterlagen" datumParam={datum} now={now} />;
}
