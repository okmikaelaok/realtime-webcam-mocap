import { Kbd } from "@/components/ui/kbd";

const HINTS = [
  { keys: "Hold Space", label: "freeze output (clutch)" },
  { keys: "1–7", label: "body region Live / Off" },
  { keys: "F1–F3", label: "pick preset movement" },
  { keys: "- +", label: "movement speed" },
  { keys: "Tab", label: "swap views" },
  { keys: "H", label: "video / silhouette / skeleton" },
  { keys: "R", label: "reset avatar view" },
  { keys: "Esc", label: "stop: all body regions Off" },
];

export function KeyHintsBar() {
  return (
    <footer className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-border px-4 py-2 text-sm text-muted-foreground">
      {HINTS.map((hint) => (
        <span key={hint.keys} className="inline-flex items-center gap-2">
          <Kbd className="h-6 px-2 text-sm">{hint.keys}</Kbd>
          {hint.label}
        </span>
      ))}
    </footer>
  );
}
