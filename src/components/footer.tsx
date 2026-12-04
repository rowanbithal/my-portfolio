import { EasterEgg } from "@/components/grid/easter-egg";

const social = [
  { href: "https://github.com/rowanbithal", label: "GitHub" },
  { href: "https://linkedin.com/in/rowanbithal", label: "LinkedIn" },
  { href: "mailto:rowan@bithal.net", label: "Email" },
];

export function Footer({ siteName }: { siteName: string }) {
  return (
    <footer className="flex flex-col gap-2 border-t border-(--color-line) py-8 text-sm text-(--color-muted) sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <span>
          © {new Date().getFullYear()} {siteName}
        </span>
        <EasterEgg />
      </div>
      <div className="flex gap-4 font-mono">
        {social.map((s) => (
          <a
            key={s.label}
            href={s.href}
            className="transition-colors hover:text-(--color-accent)"
          >
            {s.label}
          </a>
        ))}
      </div>
    </footer>
  );
}
