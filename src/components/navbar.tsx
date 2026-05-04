"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ExternalLink,
  Inbox,
  Menu,
  Settings,
  SlidersHorizontal,
  X,
  type LucideIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  matchPrefix?: string;
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Boîte de réception",
    shortLabel: "Inbox",
    icon: Inbox,
    matchPrefix: "/dashboard",
  },
  {
    href: "/dashboard/settings/form",
    label: "Formulaire",
    shortLabel: "Formulaire",
    icon: Settings,
    matchPrefix: "/dashboard/settings/form",
  },
  {
    href: "/dashboard/settings/priorities",
    label: "Priorités",
    shortLabel: "Priorités",
    icon: SlidersHorizontal,
    matchPrefix: "/dashboard/settings/priorities",
  },
];

export type NavbarProps = {
  profileSlug?: string;
  profileName?: string;
};

export function Navbar({ profileSlug, profileName }: NavbarProps) {
  const pathname = usePathname() ?? "/dashboard";
  const [open, setOpen] = useState(false);

  // Determine active item: prefer the most specific match (longest matching prefix).
  const activeItem = NAV_ITEMS.reduce<NavItem | null>((best, item) => {
    const prefix = item.matchPrefix ?? item.href;
    if (!pathname.startsWith(prefix)) return best;
    if (!best) return item;
    const bestPrefix = best.matchPrefix ?? best.href;
    return prefix.length > bestPrefix.length ? item : best;
  }, null);

  const closeMenu = () => setOpen(false);

  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="flex h-14 items-center gap-3 px-3 sm:h-16 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 truncate"
          aria-label="LinkedIn Gatekeeper — Accueil"
        >
          <span
            aria-hidden
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-foreground text-[11px] font-semibold tracking-tight text-background"
          >
            LG
          </span>
          <span className="hidden text-sm font-semibold tracking-tight sm:inline">
            LinkedIn Gatekeeper
          </span>
        </Link>

        <nav className="ml-2 hidden items-center gap-1 md:flex" aria-label="Sections">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              active={item === activeItem}
            />
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {profileName && (
            <span className="hidden truncate text-xs text-muted-foreground lg:inline">
              {profileName}
            </span>
          )}
          {profileSlug && (
            <Link
              href={`/u/${profileSlug}`}
              target="_blank"
              rel="noreferrer"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "hidden sm:inline-flex",
              )}
            >
              Aperçu public
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-foreground/80 transition-colors hover:bg-muted md:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="mobile-nav"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t bg-background/95 md:hidden"
          >
            <nav
              aria-label="Sections (mobile)"
              className="flex flex-col gap-1 p-2"
            >
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  active={item === activeItem}
                  layout="row"
                  onNavigate={closeMenu}
                />
              ))}
              {profileSlug && (
                <Link
                  href={`/u/${profileSlug}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={closeMenu}
                  className="mt-1 flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm font-medium"
                >
                  Aperçu public
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function NavLink({
  item,
  active,
  layout = "tab",
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  layout?: "tab" | "row";
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  if (layout === "row") {
    return (
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
        className={cn(
          "flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
          active
            ? "bg-muted text-foreground"
            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
        )}
      >
        <Icon className="h-4 w-4" />
        {item.label}
      </Link>
    );
  }
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
        active
          ? "text-foreground"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="h-4 w-4" />
      <span>{item.shortLabel}</span>
      {active && (
        <motion.span
          layoutId="navbar-active-pill"
          className="absolute inset-0 -z-10 rounded-md bg-muted"
          transition={{ type: "spring", damping: 30, stiffness: 320 }}
          aria-hidden
        />
      )}
    </Link>
  );
}
