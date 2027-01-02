"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, Moon, ShieldCheck, Sun } from "lucide-react";
import Link from "@core/routing/link";
import { useRouter } from "@core/routing/navigation";
import { BRAND } from "@core/config/branding";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { Button } from "@core/ui/button";
import { AuthCampusBackdrop } from "@modules/auth/core";
import type { LegalDocument, LegalInlineNode } from "../legal/legalContent";
import "../legal/legal-campus.css";

const SCRIPE_MARK_SRC = "/images/auth/scripe-mark-3d.webp";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function renderInlineNodes(nodes: LegalInlineNode[]) {
  return nodes.map((node, idx) => {
    if (typeof node === "string") {
      return <span key={idx}>{node}</span>;
    }
    if ("b" in node) {
      return <strong key={idx}>{node.b}</strong>;
    }
    if ("mailto" in node) {
      return (
        <a key={idx} href={`mailto:${node.mailto}`}>
          {node.mailto}
        </a>
      );
    }
    return (
      <Link key={idx} href={node.link.href}>
        {node.link.label}
      </Link>
    );
  });
}

export interface AuthLegalPageShellProps {
  doc: LegalDocument;
}

/**
 * Full-page Auth Campus legal & trust layout matching the handover pixel-for-pixel:
 * sticky top header with Back + SCRIPE mark + 44px Lang/Theme toggles, hero block
 * with metadata pills and shield note, sticky TOC + frosted reading article,
 * cross-link CTA card, and legal footer.
 */
export function AuthLegalPageShell({ doc }: AuthLegalPageShellProps) {
  const { direction, language, setLanguage, t } = useI18n();
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter();
  const [activeId, setActiveId] = useState<string>(doc.sections[0]?.id ?? "");

  const isArabic = language === "ar";
  const isDark = resolvedTheme === "dark";

  const effectiveActiveId = doc.sections.some((s) => s.id === activeId)
    ? activeId
    : (doc.sections[0]?.id ?? "");

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.title = `${doc.title} — ${BRAND.name}`;
    }
  }, [doc.title]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return;
    }
    const elements = doc.sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-96px 0px -60% 0px", threshold: [0, 0.1] },
    );

    for (const el of elements) {
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, [doc.sections]);

  const handleBack = () => {
    if (typeof window !== "undefined") {
      const hasSameOriginReferrer =
        Boolean(document.referrer) &&
        document.referrer.startsWith(window.location.origin);
      if (window.history.length > 1 && hasSameOriginReferrer) {
        window.history.back();
        return;
      }
    }
    router.push("/login");
  };

  const handleTocClick = (event: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    event.preventDefault();
    setActiveId(sectionId);
    target.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  };

  const handleToggleLanguage = () => {
    setLanguage(isArabic ? "en" : "ar");
  };

  const handleToggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <div
      data-auth-campus=""
      data-theme={resolvedTheme}
      dir={direction}
      className="legal-screen"
    >
      <AuthCampusBackdrop scene="legal" />

      <header className="legal-top">
        <Button type="button" variant="ghost" className="legal-back" onClick={handleBack}>
          <ArrowLeft className="ic auth-ic-flip" aria-hidden="true" />
          <span>{doc.backLabel}</span>
        </Button>

        <Link href="/login" className="brand no-underline">
          <img src={SCRIPE_MARK_SRC} alt={BRAND.name} decoding="async" />
          <div className="bname">{BRAND.name}</div>
        </Link>

        <fieldset className="tools m-0 border-0 p-0" aria-label={t("auth.a11y.topActionsLabel")}>
          <Button
            type="button"
            variant="ghost"
            className="pill-btn lang-btn"
            onClick={handleToggleLanguage}
            aria-label={t("auth.campus.switchLanguage")}
          >
            <span>{isArabic ? "عربي" : "EN"}</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="circle-btn theme-btn"
            onClick={handleToggleTheme}
            aria-label={isDark ? t("auth.campus.switchToLight") : t("auth.campus.switchToDark")}
            title={isDark ? t("auth.campus.switchToLight") : t("auth.campus.switchToDark")}
          >
            {isDark ? (
              <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </Button>
        </fieldset>
      </header>

      <main className="legal-wrap">
        <div className="legal-hero">
          <p className="eyebrow">{doc.eyebrow}</p>
          <h1 id={`${doc.id}-title`} tabIndex={-1}>
            {doc.title}
          </h1>
          <p className="lsub2">{doc.lead}</p>
          <div className="legal-meta">
            <span>{doc.version}</span>
            <span>
              <span>{doc.contactLabel}</span>
              <a href={`mailto:${doc.contactEmail}`}>{doc.contactEmail}</a>
            </span>
          </div>
          <div className="legal-note">
            <ShieldCheck aria-hidden="true" />
            <div>
              <b>{doc.noteTitle}</b>
              <p>{doc.noteBody}</p>
            </div>
          </div>
        </div>

        <div className="legal-grid">
          <aside className="legal-toc" aria-label={doc.tocTitle}>
            <h2>{doc.tocTitle}</h2>
            <nav>
              {doc.sections.map((section, idx) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className={cn(effectiveActiveId === section.id && "active")}
                  onClick={(e) => handleTocClick(e, section.id)}
                >
                  <span className="tn">{idx + 1}</span>
                  <span>{section.title}</span>
                </a>
              ))}
            </nav>
          </aside>

          <article className="legal-doc" dir={direction}>
            {doc.sections.map((section, idx) => (
              <section key={section.id} id={section.id}>
                <h2>
                  <span className="sn">{idx + 1}</span>
                  <span>{section.title}</span>
                </h2>
                {section.blocks.map((block, bIdx) => {
                  if (block.kind === "p") {
                    return <p key={bIdx}>{renderInlineNodes(block.nodes)}</p>;
                  }
                  return (
                    <ul key={bIdx}>
                      {block.items.map((item, iIdx) => (
                        <li key={iIdx}>{renderInlineNodes(item)}</li>
                      ))}
                    </ul>
                  );
                })}
              </section>
            ))}
          </article>
        </div>

        <div className="legal-cross">
          <div>
            <h3>{doc.crossTitle}</h3>
            <p>{doc.crossBody}</p>
          </div>
          <Button asChild className="btn-lime">
            <Link href={doc.crossHref}>
              <span>{doc.crossCta}</span>
              <ArrowRight className="ic auth-ic-flip" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <footer className="legal-foot" aria-label={doc.navAriaLabel}>
          <span>{doc.copyright}</span>
          <span aria-hidden="true"> · </span>
          <Link
            href="/terms"
            className={cn("foot-legal", doc.id === "terms" && "current")}
          >
            {doc.footerLabels.terms}
          </Link>
          <span aria-hidden="true"> · </span>
          <Link
            href="/privacy"
            className={cn("foot-legal", doc.id === "privacy" && "current")}
          >
            {doc.footerLabels.privacy}
          </Link>
          <span aria-hidden="true"> · </span>
          <Link
            href="/security-policy"
            className={cn("foot-legal", doc.id === "security" && "current")}
          >
            {doc.footerLabels.security}
          </Link>
        </footer>
      </main>
    </div>
  );
}
