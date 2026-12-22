import { ExternalLink, Info } from "lucide-react";
import { Popover } from "radix-ui";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { version } from "../../package.json";

const AUTHOR = "okmikaelaok";
const AUTHOR_URL = `https://github.com/${AUTHOR}`;
const SOURCE_URL = `${AUTHOR_URL}/realtime-webcam-mocap`;
const COPYRIGHT_YEAR = 2026;

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="rounded-sm font-medium text-foreground underline underline-offset-4 outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export function AboutButton() {
  const [open, setOpen] = useState(false);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <Button
          size="icon"
          variant="ghost"
          className="rounded-full"
          aria-label="About this app"
          title="About this app"
        >
          <Info aria-hidden="true" className="size-5" />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          aria-labelledby="about-title"
          onEscapeKeyDown={() => setOpen(false)}
          className="z-50 flex w-80 flex-col gap-3 rounded-xl border border-border bg-popover p-4 text-sm text-muted-foreground shadow-lg outline-none"
        >
          <div>
            <h2
              id="about-title"
              className="text-base font-semibold text-foreground"
            >
              Realtime Webcam Mocap
            </h2>
            <p>Version {version} · experimental</p>
          </div>
          <p>
            © {COPYRIGHT_YEAR} <TextLink href={AUTHOR_URL}>{AUTHOR}</TextLink>
          </p>
          <p>
            Free software under the{" "}
            <TextLink href={`${SOURCE_URL}/blob/main/LICENSE`}>
              GNU GPLv3
            </TextLink>
            : you may share and change it under the same license. It comes with
            no warranty.
          </p>
          <p>
            Built with MediaPipe, Three.js and React. See the{" "}
            <TextLink href={`${SOURCE_URL}/blob/main/THIRD_PARTY_NOTICES.md`}>
              third-party credits
            </TextLink>
            .
          </p>
          <Button asChild variant="outline" className="text-foreground">
            <a href={SOURCE_URL} target="_blank" rel="noreferrer">
              Source code on GitHub
              <ExternalLink aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
