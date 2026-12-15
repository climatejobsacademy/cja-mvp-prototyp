import { BookOpen, Calendar, House, Target } from "lucide-react";

// Die vier Bereiche der Hauptnavigation: eine Quelle für die Kopfleiste (app-nav.tsx)
// und die Hilfe-Seite (hilfe/inhalte.tsx). Name, Adresse und Symbol ändern sich dort mit.
export const NAV_BEREICHE = [
  { href: "/home", label: "Home", icon: House },
  { href: "/schedule", label: "Stundenplan", icon: Calendar },
  { href: "/kompetenzen", label: "Kompetenzen", icon: Target },
  { href: "/content", label: "Programm", icon: BookOpen },
];
