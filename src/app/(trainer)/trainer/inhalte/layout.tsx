import { RahmenMitLeiste } from "../rahmen-mit-leiste";

export default function InhalteLayout({ children }: { children: React.ReactNode }) {
  return (
    <RahmenMitLeiste bereich="inhalte" name="Inhalte">
      {children}
    </RahmenMitLeiste>
  );
}
