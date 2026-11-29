import { ArrowUp, Clock, ExternalLink, Mail, MapPin, Phone, Shield } from "lucide-react";
import { LanguageMode } from "../types/api";
import { COPY, getSiteBrandCopy } from "../utils/i18n";
import { JanSevaLogo } from "./JanSevaLogo";

interface SiteFooterProps {
  language: LanguageMode;
}

export function SiteFooter({ language }: SiteFooterProps) {
  const brand = getSiteBrandCopy(language);
  const copy = COPY[language];

  return (
    <footer id="contact-footer" className="no-print mt-12 border-t border-[#1E293B] bg-[#0F172A] text-[#E2E8F0]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-12">
          {/* Column 1: Logo & Civic Mission */}
          <div className="space-y-3 md:col-span-4">
            <div className="flex items-center gap-3">
              <JanSevaLogo className="h-11 w-11 shrink-0" />
              <div>
                <div className="text-lg font-extrabold tracking-tight text-white">JanSeva</div>
                <div className="text-xs font-medium text-[#93C5FD]">{brand.brandSubtitle}</div>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#CBD5E1]">{brand.missionText}</p>
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#34D399]/30 bg-[#064E3B]/50 px-2.5 py-1.5 text-[11px] font-semibold text-[#6EE7B7]">
              <Shield className="h-3.5 w-3.5 shrink-0" />
              <span>{brand.safeBadge}</span>
            </div>
          </div>

          {/* Column 2: Contact, Helpline Numbers, Email & Hours */}
          <div className="space-y-3 md:col-span-5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
              {brand.contactTitle}
            </h3>
            <ul className="space-y-2.5 text-xs text-[#CBD5E1]">
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
                <div>
                  <div className="text-[11px] text-[#94A3B8]">{brand.tollFreeLabel}</div>
                  <a
                    href={`tel:${brand.helplineNumber.replace(/[^+\d]/g, "")}`}
                    className="font-mono text-sm font-bold text-white transition hover:text-[#93C5FD]"
                  >
                    {brand.helplineNumber}
                  </a>
                </div>
              </li>

              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#93C5FD]" />
                <div>
                  <div className="text-[11px] text-[#94A3B8]">{brand.deskPhoneLabel}</div>
                  <a
                    href={`tel:${brand.deskPhone.replace(/[^+\d]/g, "")}`}
                    className="font-mono text-xs font-semibold text-white transition hover:text-[#93C5FD]"
                  >
                    {brand.deskPhone}
                  </a>
                </div>
              </li>

              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#93C5FD]" />
                <div>
                  <div className="text-[11px] text-[#94A3B8]">{brand.emailLabel}</div>
                  <a
                    href={`mailto:${brand.email}`}
                    className="break-all font-mono text-xs font-semibold text-white transition hover:text-[#93C5FD]"
                  >
                    {brand.email}
                  </a>
                </div>
              </li>

              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#94A3B8]" />
                <div>
                  <div className="text-[11px] text-[#94A3B8]">{brand.hoursLabel}</div>
                  <div className="text-xs font-medium text-[#E2E8F0]">{brand.hoursValue}</div>
                </div>
              </li>

              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#94A3B8]" />
                <div>
                  <div className="text-[11px] text-[#94A3B8]">{brand.addressLabel}</div>
                  <div className="text-xs font-medium text-[#E2E8F0]">{brand.addressValue}</div>
                </div>
              </li>
            </ul>
          </div>

          {/* Column 3: Official Portals & Navigation */}
          <div className="flex flex-col justify-between space-y-4 md:col-span-3">
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                {brand.linksTitle}
              </h3>
              <ul className="space-y-2 text-xs">
                <li>
                  <a
                    href="https://www.tnesevai.tn.gov.in/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#CBD5E1] transition hover:text-white"
                  >
                    <span>{brand.linkEseva}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[#93C5FD]" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.tn.gov.in/scheme/data_view/6851"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#CBD5E1] transition hover:text-white"
                  >
                    <span>{brand.linkUzhavar}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[#93C5FD]" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://pmkisan.gov.in/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#CBD5E1] transition hover:text-white"
                  >
                    <span>{brand.linkPmKisan}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[#93C5FD]" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://kmut.tn.gov.in/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#CBD5E1] transition hover:text-white"
                  >
                    <span>{brand.linkKmut}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[#93C5FD]" />
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#334155] bg-[#1E293B] px-3.5 text-xs font-bold text-white transition hover:border-[#93C5FD] hover:bg-[#334155]"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span>{brand.backToTop}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Prototype Disclaimer Strip */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E293B] pt-5 text-[11px] text-[#94A3B8]">
          <span>{brand.copyright}</span>
          <span>{copy.footerNote}</span>
        </div>
      </div>
    </footer>
  );
}
