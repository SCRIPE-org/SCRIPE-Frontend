export interface SplitInstitutionTitle {
  primary: string;
  secondary: string | null;
}

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

/**
 * Returns true when the text contains Arabic script characters.
 */
export function isArabicText(value: string): boolean {
  return ARABIC_SCRIPT_RE.test(value);
}

/**
 * Splits an institution name into monumental primary and secondary lines.
 * Example (EN): "Nile Sports Club" -> { primary: "NILE", secondary: "SPORTS CLUB" }
 * Example (AR): "نادي النيل الرياضي" -> { primary: "نادي النيل الرياضي", secondary: null }
 * (or splits cleanly without uppercasing Arabic script).
 */
export function splitInstitutionTitle(name: string | null | undefined): SplitInstitutionTitle {
  const cleaned = (name ?? "").trim().replace(/\s+/g, " ");
  if (!cleaned) {
    return { primary: "", secondary: null };
  }

  const arabic = isArabicText(cleaned);
  const words = cleaned.split(" ");
  if (words.length <= 1) {
    return {
      primary: arabic ? cleaned : cleaned.toUpperCase(),
      secondary: null,
    };
  }

  // Keep Arabic titles as cohesive connected lines; split EN/Latin titles with
  // the first word monumental and the remainder as the subtitle line.
  if (arabic) {
    if (words.length <= 3) {
      return { primary: cleaned, secondary: null };
    }
    return {
      primary: words.slice(0, 2).join(" "),
      secondary: words.slice(2).join(" "),
    };
  }

  return {
    primary: words[0].toUpperCase(),
    secondary: words.slice(1).join(" ").toUpperCase(),
  };
}

/**
 * Computes a neutral 1–2 character monogram from an institution display name.
 * Never uppercases Arabic script.
 */
export function getInstitutionInitials(name: string | null | undefined): string {
  const cleaned = (name ?? "").trim().replace(/\s+/g, " ");
  if (!cleaned) return "S";
  if (isArabicText(cleaned)) {
    return cleaned.split(" ")[0].charAt(0) || "س";
  }
  const words = cleaned.split(" ").filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
}

const DEFAULT_PLATFORM_LOGO_PATHS = new Set([
  "/brand/app-logo.svg",
  "/brand/app-logo-1024.png",
  "/images/auth/scripe-mark-3d.webp",
]);

/**
 * Returns true when `logoSrc` is missing or points to the default SCRIPE platform mark.
 */
export function isDefaultPlatformLogo(logoSrc: string | null | undefined): boolean {
  const trimmed = (logoSrc ?? "").trim();
  if (!trimmed) return true;
  if (DEFAULT_PLATFORM_LOGO_PATHS.has(trimmed)) return true;
  try {
    const parsed = new URL(trimmed, "https://scripe.local");
    return DEFAULT_PLATFORM_LOGO_PATHS.has(parsed.pathname);
  } catch {
    return false;
  }
}
