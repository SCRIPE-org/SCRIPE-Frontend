import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { KeyRound, Shield, Smartphone, Zap } from "lucide-react";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: "ltr" as const,
    language: "en" as const,
    isRtl: false,
    setLanguage: vi.fn(),
  }),
}));

vi.mock("@core/hooks/use-effective-reduced-motion", () => ({
  useEffectiveReducedMotion: () => true,
}));

vi.mock("@core/ui/chart", async () => {
  const actual = await vi.importActual<typeof import("@core/ui/chart")>("@core/ui/chart");
  return {
    ...actual,
    ScripeRadialGauge: ({
      ariaLabel,
      centerValue,
      centerLabel,
      value,
      tone,
    }: {
      ariaLabel: string;
      centerValue?: React.ReactNode;
      centerLabel?: React.ReactNode;
      value: number | null;
      tone?: string;
    }) => (
      <div
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Test double for ECharts Canvas gauge.
        role="img"
        aria-label={ariaLabel}
        data-testid="mock-radial-gauge"
        data-value={value === null ? "null" : String(value)}
        data-tone={tone}
      >
        <span>{centerValue}</span>
        <span>{centerLabel}</span>
      </div>
    ),
  };
});

import { CopyIdInline } from "../copy-id-inline";
import { CellIdentity } from "@core/crud/cells/CellIdentity";
import { EntityIconTile, resolveEntityIconTone } from "../entity-icon-tile";
import { HorizontalStepper } from "../horizontal-stepper";
import { IdentityNoticeBanner } from "../identity-notice-banner";
import { LifecycleTimeline } from "../lifecycle-timeline";
import { SecurityPostureCard } from "../security-posture-card";
import { StatCard } from "../stat-card";
import { StatusPillTabs } from "../status-pill-tabs";
import { VisualOptionCardGrid } from "../visual-option-card-grid";

describe("Flagship @core/ui/* Primitives", () => {
  const writeTextMock = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    writeTextMock.mockClear();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: writeTextMock },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("EntityIconTile enforces closed Nexus semantic token allowlist", () => {
    const { rerender, container } = render(
      <EntityIconTile icon={KeyRound} tone="lime" size="lg" />,
    );
    expect(container.querySelector("[data-tone='lime']")).toBeInTheDocument();

    expect(resolveEntityIconTone("emerald")).toBe("emerald");
    expect(resolveEntityIconTone("url(evil)")).toBe("neutral");
    expect(resolveEntityIconTone("toString")).toBe("neutral");

    rerender(<EntityIconTile icon={Shield} tone={"toString" as never} size="sm" />);
    expect(container.querySelector("[data-tone='neutral']")).toBeInTheDocument();
  });

  it("StatCard renders optional sparkline, progress bar, and footer action without nesting errors", () => {
    const onCardClick = vi.fn();
    const onActionClick = vi.fn();
    render(
      <StatCard
        label="Active Keys"
        value={18}
        compact
        onClick={onCardClick}
        sparkline={<span data-testid="inline-spark">spark</span>}
        progress={{
          value: 18,
          max: 24,
          variant: "success",
          label: "Active share",
          showPercent: true,
        }}
        action={{ label: "View near limits", onClick: onActionClick }}
      />,
    );

    expect(screen.getByTestId("inline-spark")).toBeInTheDocument();
    expect(screen.getByText("75%")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "18");

    fireEvent.click(screen.getByRole("button", { name: "View near limits" }));
    expect(onActionClick).toHaveBeenCalledTimes(1);
    expect(onCardClick).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Active Keys" }));
    expect(onCardClick).toHaveBeenCalledTimes(1);
  });

  it("LifecycleTimeline supports icon nodes, actor, metaChips, compact mode, and click selection", () => {
    const onSelect = vi.fn();
    render(
      <LifecycleTimeline
        compact
        emptyMessage="No events"
        items={[
          {
            id: "evt-1",
            badgeLabel: "Scopes Updated",
            badgeTone: "info",
            icon: Shield,
            actor: "Seif Moustafa",
            reason: "Tightened read permissions",
            metaChips: ["scopes", "rateLimit"],
            timestampLabel: "2026-12-31 12:00 UTC",
            onSelect,
          },
        ]}
      />,
    );

    expect(screen.getByText("Seif Moustafa")).toBeInTheDocument();
    expect(screen.getByText("scopes")).toBeInTheDocument();
    expect(screen.getByText("rateLimit")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Scopes Updated/ }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("StatusPillTabs supports roving arrow keyboard nav, counts, and loading skeletons", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <StatusPillTabs
        ariaLabel="Filter by status"
        activeKey="all"
        onChange={onChange}
        items={[
          { key: "all", label: "All", count: 12, tone: "neutral" },
          { key: "active", label: "Active", count: 9, tone: "success" },
          { key: "expired", label: "Expired", count: 3, tone: "danger" },
        ]}
      />,
    );

    const allTab = screen.getByRole("tab", { name: /All/ });
    const activeTab = screen.getByRole("tab", { name: /Active/ });
    expect(allTab).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(allTab, { key: "ArrowRight" });
    expect(activeTab).toHaveFocus();
    expect(onChange).toHaveBeenCalledWith("active");

    rerender(
      <StatusPillTabs
        ariaLabel="Filter by status"
        activeKey="all"
        onChange={onChange}
        loading
        items={[{ key: "all", label: "All", count: 0 }]}
      />,
    );
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });

  it("VisualOptionCardGrid handles single radiogroup keyboard selection and active wash", () => {
    const onChange = vi.fn();
    render(
      <VisualOptionCardGrid
        ariaLabel="Select use case"
        value="mobile"
        onChange={onChange}
        columns={2}
        options={[
          {
            value: "mobile",
            title: "Mobile App",
            description: "iOS and Android clients",
            icon: Smartphone,
            badge: "Popular",
          },
          {
            value: "automation",
            title: "Automation",
            description: "Scheduled backend jobs",
            icon: Zap,
          },
        ]}
      />,
    );

    const mobileCard = screen.getByRole("radio", { name: /Mobile App/ });
    const autoCard = screen.getByRole("radio", { name: /Automation/ });
    expect(mobileCard).toHaveAttribute("aria-checked", "true");
    expect(mobileCard).toHaveAttribute("data-selected", "true");

    fireEvent.keyDown(mobileCard, { key: "ArrowRight" });
    expect(autoCard).toHaveFocus();
    expect(onChange).toHaveBeenCalledWith("automation");
  });

  it("HorizontalStepper allows navigating completed steps while locking future steps by default", () => {
    const onStepSelect = vi.fn();
    render(
      <HorizontalStepper
        ariaLabel="Create API key steps"
        activeIndex={1}
        onStepSelect={onStepSelect}
        steps={[
          { key: "use-case", label: "Use Case" },
          { key: "details", label: "Details" },
          { key: "security", label: "Security" },
        ]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Use Case/ }));
    expect(onStepSelect).toHaveBeenCalledWith(0);
    expect(screen.queryByRole("button", { name: /Security/ })).not.toBeInTheDocument();
    expect(within(screen.getByRole("list")).getByText("Details").closest("li")).toHaveAttribute(
      "aria-current",
      "step",
    );
  });

  it("SecurityPostureCard renders deterministic score, check statuses including restricted, and recommendation actions", () => {
    const onAction = vi.fn();
    render(
      <SecurityPostureCard
        title="Security Posture"
        score={75}
        maxScore={80}
        grade="strong"
        gradeLabel="Strong"
        gaugeAriaLabel="Security score 75 of 80"
        checks={[
          { id: "exp", label: "Bounded expiration", status: "pass", pointsLabel: "20/20" },
          { id: "ip", label: "IP allowlist", status: "restricted" },
          { id: "rate", label: "Rate limit", status: "warn", pointsLabel: "5/10" },
        ]}
        recommendationsTitle="Recommendations"
        recommendations={[
          {
            id: "r1",
            label: "Configure rate limit",
            severity: "medium",
            severityLabel: "متوسطة",
            actionLabel: "Fix",
            onAction,
          },
        ]}
      />,
    );

    expect(screen.getByTestId("mock-radial-gauge")).toHaveAttribute("data-value", "75");
    expect(screen.getByTestId("mock-radial-gauge")).toHaveAttribute("data-tone", "success");
    expect(screen.getByText("Strong")).toBeInTheDocument();
    expect(screen.getByText("متوسطة")).toBeInTheDocument();
    expect(screen.getByText("IP allowlist").closest("li")).toHaveAttribute(
      "data-status",
      "restricted",
    );

    fireEvent.click(screen.getByRole("button", { name: "Fix" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("IdentityNoticeBanner copies public ID, honors noticeTone and canCopyPublicId FLS guard", async () => {
    const { rerender, container } = render(
      <IdentityNoticeBanner
        icon={KeyRound}
        title="Production Mobile Key"
        subtitle="Mobile App"
        publicId="key_pub_01H8XYZ"
        publicIdLabel="Key ID"
        copyLabel="Copy ID"
        copiedLabel="Copied"
        noticeTone="warning"
        noticeTitle="Secret not available here"
        noticeDescription="Secrets are only shown once at creation."
      />,
    );

    expect(container.querySelector("[data-notice-tone='warning']")).toBeInTheDocument();
    expect(screen.getByText("Secret not available here")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Copy ID" }));
    await waitFor(() => expect(writeTextMock).toHaveBeenCalledWith("key_pub_01H8XYZ"));
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();

    rerender(
      <IdentityNoticeBanner
        icon={KeyRound}
        title="Restricted Key"
        publicId="key_pub_01H8XYZ"
        canCopyPublicId={false}
        copyLabel="Copy ID"
      />,
    );
    expect(screen.queryByRole("button", { name: "Copy ID" })).not.toBeInTheDocument();
  });

  it("supports StatCard layout='reference', VisualOptionCardGrid density='compact', and CopyIdInline", async () => {
    const onCardAction = vi.fn();
    const { container } = render(
      <div>
        <StatCard
          layout="reference"
          label="Near Limits"
          value={1}
          subtitle="At or above threshold"
          icon={Shield}
          tone="warning"
          trend={{ value: 12.1 }}
          action={{ label: "View", onClick: onCardAction }}
        />
        <VisualOptionCardGrid
          ariaLabel="Use cases"
          density="compact"
          value="mobile"
          onChange={() => {}}
          columns={4}
          options={[
            {
              value: "mobile",
              title: "Mobile App",
              description: "iOS & Android",
              icon: Smartphone,
            },
          ]}
        />
        <CopyIdInline
          value="sc_live_DEMO1"
          copyLabel="Copy prefix"
          copiedLabel="Copied prefix"
          ellipsis
        />
      </div>,
    );

    expect(container.querySelector("[data-density='compact']")).toBeInTheDocument();
    expect(screen.getByText("+12.1%")).toHaveAttribute("dir", "ltr");
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    expect(onCardAction).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Copy prefix" }));
    await waitFor(() => expect(writeTextMock).toHaveBeenCalledWith("sc_live_DEMO1"));
    expect(screen.getByRole("button", { name: "Copied prefix" })).toBeInTheDocument();
  });

  it("supports plain CellIdentity icons, editorial LifecycleTimeline, collapsible SecurityPostureCard, and plain VisualOptionCardGrid", () => {
    const { container } = render(
      <div>
        <CellIdentity icon={KeyRound} iconAppearance="plain" primary="Checkout Key" />
        <LifecycleTimeline
          variant="editorial"
          emptyMessage="No events"
          items={[
            {
              id: "ed-1",
              badgeLabel: "Key rotated",
              reason: "Routine 90-day rotation",
              timestampLabel: "2h ago",
              dotTone: "warning",
            },
          ]}
        />
        <SecurityPostureCard
          title="Security posture"
          eyebrow="Security & best practices"
          score={65}
          maxScore={80}
          grade="good"
          gradeLabel="Good"
          gaugeAriaLabel="Score"
          visual="bar"
          collapsibleFactors
          toggleFactorsLabel="View 2 factors"
          checks={[
            { id: "c1", label: "Bounded expiration", status: "pass" },
            { id: "c2", label: "IP allowlist", status: "warn" },
          ]}
        />
        <VisualOptionCardGrid
          ariaLabel="Options"
          iconAppearance="plain"
          value="mobile"
          onChange={() => {}}
          options={[
            { value: "mobile", title: "Mobile App", icon: Smartphone },
            { value: "auto", title: "Automation", icon: Zap },
          ]}
        />
      </div>,
    );

    expect(container.querySelector("[data-tone]")).not.toBeInTheDocument();
    expect(container.querySelector("[data-variant='editorial']")).toBeInTheDocument();
    expect(screen.getByText("Key rotated")).toBeInTheDocument();
    expect(screen.queryByText("Bounded expiration")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View 2 factors" }));
    expect(screen.getByText("Bounded expiration")).toBeInTheDocument();
  });
});
