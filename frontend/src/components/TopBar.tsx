import { useState } from "react";
import { Globe, Mail, Menu, Phone, RotateCcw, X } from "lucide-react";
import { LanguageMode } from "../types/api";
import { getSiteBrandCopy } from "../utils/i18n";
import { JanSevaLogo } from "./JanSevaLogo";

interface TopBarProps {
  language: LanguageMode;
  onLanguageChange: (lang: LanguageMode) => void;
  onResetSession: () => void;
}

const LANG_OPTIONS: Array<{ id: LanguageMode; label: string }> = [
  { id: "en", label: "English" },
  { id: "ta", label: "தமிழ்" },
  { id: "tanglish", label: "Tanglish" },
  { id: "te", label: "తెలుగు" },
  { id: "hi", label: "हिन्दी" },
];

export function TopBar({ language, onLanguageChange, onResetSession }: TopBarProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const brand = getSiteBrandCopy(language);

  const navItems = [
    { href: "#voice-assistant", label: brand.navAssistant },
    { href: "#notice-check", label: brand.navNotice },
    { href: "#action-plan", label: brand.navChecklist },
    { href: "#schemes-directory", label: brand.navSchemes },
    { href: "#contact-footer", label: brand.navContact },
  ];

  return (
    <div className="no-print sticky top-0 z-30 shadow-xs">
      {/* Tier 1: Authentic Civic Utility & Language Bar */}
      <div className="bg-[#0F172A] text-[#E2E8F0]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-[11px] font-medium sm:px-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a
              href={`tel:${brand.helplineNumber.replace(/[^+\d]/g, "")}`}
              className="inline-flex items-center gap-1.5 text-white transition hover:text-[#93C5FD]"
            >
              <Phone className="h-3 w-3 shrink-0 text-[#34D399]" />
              <span>
                {brand.headerHelplineLabel}: <strong className="font-bold">{brand.helplineNumber}</strong>
              </span>
            </a>
            <a
              href={`mailto:${brand.email}`}
              className="hidden items-center gap-1.5 text-[#CBD5E1] transition hover:text-white lg:inline-flex"
            >
              <Mail className="h-3 w-3 shrink-0 text-[#93C5FD]" />
              <span>{brand.email}</span>
            </a>
          </div>

          {/* Compact 5-Language Switcher integrated into the portal utility bar */}
          <div
            className="flex flex-wrap items-center gap-1"
            role="group"
            aria-label="Choose website language"
          >
            <Globe className="mr-0.5 hidden h-3 w-3 text-[#93C5FD] sm:inline" />
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onLanguageChange(opt.id)}
                className={`rounded px-2 py-0.5 text-[11px] font-bold transition ${
                  language === opt.id
                    ? "bg-white text-[#0F172A] shadow-xs"
                    : "text-[#CBD5E1] hover:bg-white/10 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tier 2: Full-Featured Main Website Navigation Header */}
      <header className="border-b border-[#E4E0D5] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a
            href="#top"
            className="flex min-w-0 items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0041CA]"
          >
            <JanSevaLogo className="h-10 w-10 shrink-0 drop-shadow-xs sm:h-11 sm:w-11" />
            <div className="min-w-0">
              <div className="text-lg font-extrabold tracking-tight text-[#111827] leading-tight">
                JanSeva
              </div>
              <p className="truncate text-[11px] font-medium text-[#4B5563]">
                {brand.brandSubtitle}
              </p>
            </div>
          </a>

          {/* Primary Desktop Website Menu */}
          <nav aria-label="Main navigation" className="hidden items-center gap-6 md:flex">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-xs font-bold text-[#374151] transition hover:text-[#0041CA]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right Action Controls + Mobile Drawer Toggle */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onResetSession}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0041CA] px-3.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#0034A3]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{brand.newCaseBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              aria-expanded={mobileNavOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-[#DFDBD0] bg-white text-[#111827] md:hidden"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Clean Responsive Mobile Menu Drawer */}
        {mobileNavOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[#ECE9DF] bg-[#FAF9F6] px-4 py-3 md:hidden"
          >
            <div className="grid gap-1">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-lg px-3 py-2 text-xs font-bold text-[#111827] hover:bg-white hover:text-[#0041CA]"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </nav>
        )}
      </header>
    </div>
  );
}
