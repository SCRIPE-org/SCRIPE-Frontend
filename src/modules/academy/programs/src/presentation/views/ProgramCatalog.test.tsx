import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { en, ar } from "../../../locales";
import { ProgramCard } from "./ProgramCard";
import { ProgramOfferings } from "./ProgramOfferings";
import type { AcademyProgram } from "../../domain/entities/AcademyProgram";

const push = vi.hoisted(() => vi.fn());
vi.mock("@core/routing/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@core/routing/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
const program: AcademyProgram = {
  id: "abc /1",
  code: "ELITE",
  sportId: "football",
  nameEn: "Football",
  nameAr: "كرة القدم",
  level: "Beginner",
  genderCriteria: "Mixed",
  minAge: 6,
  maxAge: 12,
  status: "Draft",
  version: 1,
};
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it.each(["en", "ar"] as const)(
  "shows localized card labels and responds to revoked publish access in %s",
  (language) => {
    const labels = (language === "ar" ? ar : en).academyPrograms;
    const name = language === "ar" ? program.nameAr : program.nameEn;
    const open = vi.fn(),
      publish = vi.fn();
    const card = (canPublish: boolean, publishing = false) => (
      <I18nProvider initialLanguage={language} isolatedPreview locales={[{ en, ar }]}>
        <ProgramCard
          program={program}
          canPublish={canPublish}
          publishing={publishing}
          onPublish={publish}
          onOpen={open}
        />
      </I18nProvider>
    );
    const { rerender } = render(card(true));
    expect(screen.getByAltText(name)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: labels.manage + " " + name }));
    expect(open).toHaveBeenCalledWith(program.id);
    fireEvent.click(screen.getByRole("button", { name: labels.publish }));
    expect(publish).toHaveBeenCalledWith(program);
    rerender(card(true, true));
    expect(screen.getByRole("button", { name: labels.publish })).toBeDisabled();
    rerender(card(false));
    expect(screen.queryByRole("button", { name: labels.publish })).toBeNull();
  },
);

it.each(["en", "ar"] as const)(
  "scopes the offering shortcut and encodes the program ID in %s",
  (language) => {
    const labels = (language === "ar" ? ar : en).academyPrograms.drawer;
    const offering = (canCreate: boolean) => (
      <I18nProvider initialLanguage={language} isolatedPreview locales={[{ en, ar }]}>
        <ProgramOfferings
          selectedProgram={program}
          offerings={[]}
          loading={false}
          canCreate={canCreate}
        />
      </I18nProvider>
    );
    const { rerender } = render(offering(false));
    expect(screen.queryByRole("button", { name: labels.createOfferingForProgram })).toBeNull();
    expect(screen.getByRole("link", { name: labels.viewAllOfferings })).toHaveAttribute(
      "href",
      "/academy/offerings?programId=abc%20%2F1",
    );
    rerender(offering(true));
    fireEvent.click(screen.getByRole("button", { name: labels.createOfferingForProgram }));
    expect(push).toHaveBeenCalledWith("/academy/offerings?programId=abc%20%2F1&create=true");
  },
);
