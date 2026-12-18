import { RahmenMitLeiste } from "../rahmen-mit-leiste";

export default function LernendeLayout({ children }: { children: React.ReactNode }) {
  return (
    <RahmenMitLeiste bereich="lernende" name="Lernende">
      {children}
    </RahmenMitLeiste>
  );
}
