import React, { useRef, useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecordActionBar, RecordActionMenu } from "../RecordActionMenu";
import { RecordExperienceHost } from "../RecordExperienceHost";
import {
  createDefaultRecordDisplayPreferences,
  updateRegistryRecordOverride,
} from "../record-presentation-preferences";
import type {
  RecordActionDescriptor,
  RecordDisplayPreferencesState,
  RecordExperienceCapability,
} from "../types";

let mockDirection: "ltr" | "rtl" = "ltr";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: mockDirection === "rtl" ? "ar" : "en",
    direction: mockDirection,
    setLanguage: vi.fn(),
    t: (key: string, params?: Record<string, string | number>) => {
      if (!params) return key;
      return Object.entries(params).reduce(
        (acc, [k, v]) => acc.replace(`{${k}}`, String(v)).replace(`{{${k}}}`, String(v)),
        key,
      );
    },
  }),
}));

const USERS_CAP: RecordExperienceCapability = {
  registryKey: "identity.customer-accounts",
  allowedViewModes: ["full_page", "side_sheet", "split_view", "expanded_row", "dialog"],
  allowedEditModes: ["full_page", "side_sheet", "dialog"],
  domainDefaultView: "side_sheet",
  domainDefaultEdit: "side_sheet",
  minSplitWidth: 940,
  minExpandedRowWidth: 640,
  getCanonicalHref: (id) => `/customer-accounts/${id}`,
};

interface SampleRecord {
  id: string;
  name: string;
}

describe("RecordActionMenu, RecordActionBar & RecordExperienceHost — SCRIPE-820 Amendment A", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDirection = "ltr";
  });

  it("enforces Amendment A in RecordActionMenu & RecordActionBar: single View details, Edit, zero presentation modes, <=1 primary CTA, and accessible confirmation", async () => {
    const confirmSpy = vi.spyOn(window, "confirm");
    const onView = vi.fn();
    const onEdit = vi.fn();
    const onApprove = vi.fn();
    const onDelete = vi.fn();
    const record: SampleRecord = { id: "u-1", name: "Omar Hassan" };

    const domainActions: RecordActionDescriptor<SampleRecord>[] = [
      // Prohibited presentation-mode choices MUST be stripped structurally
      {
        id: "open-side-sheet",
        label: "Open in Side Sheet",
        kind: "utility",
        onExecute: vi.fn(),
      },
      {
        id: "open-full-page",
        label: "Open in Full Page",
        kind: "utility",
        onExecute: vi.fn(),
      },
      {
        id: "open-split-view",
        label: "Split View",
        kind: "utility",
        onExecute: vi.fn(),
      },
      {
        id: "approve",
        label: "Approve",
        kind: "workflow",
        primary: true,
        authorized: true,
        eligible: true,
        onExecute: onApprove,
      },
      {
        id: "archive",
        label: "Archive",
        kind: "workflow",
        authorized: true,
        eligible: false,
        ineligibleReason: "Active assignments must be reassigned first.",
        onExecute: vi.fn(),
      },
      {
        id: "secret-action",
        label: "Forbidden Admin Action",
        kind: "utility",
        authorized: false,
        onExecute: vi.fn(),
      },
      {
        id: "delete",
        label: "Delete user",
        kind: "destructive",
        authorized: true,
        requiresConfirmation: true,
        confirmationTitle: "Delete Omar Hassan?",
        onExecute: onDelete,
      },
    ];

    render(
      <div>
        <RecordActionMenu
          record={record}
          onViewDetails={onView}
          onEdit={onEdit}
          actions={domainActions}
        />
        <RecordActionBar
          record={record}
          actions={[
            {
              id: "edit",
              label: "Edit",
              kind: "edit",
              primary: true,
              onExecute: onEdit,
            },
            ...domainActions,
          ]}
        />
      </div>,
    );

    // Inline RecordActionBar MUST enforce <= 1 primary CTA and strip prohibited modes + unauthorized actions
    const bar = screen.getByTestId("record-action-bar");
    expect(bar.querySelectorAll('[data-primary-cta="true"]')).toHaveLength(1);
    expect(bar).not.toHaveTextContent(/Side Sheet|Full Page|Split View|Forbidden Admin Action/i);

    // Open RecordActionMenu via keyboard Enter on Radix DropdownMenuTrigger
    const trigger = screen.getByTestId("record-action-menu-trigger");
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "Enter" });

    const menu = await screen.findByTestId("record-action-menu-content");
    expect(menu).toHaveTextContent("recordExperience.actions.viewDetails");
    expect(menu).toHaveTextContent("recordExperience.actions.edit");
    expect(menu).toHaveTextContent("Approve");
    expect(menu).toHaveTextContent("Archive");
    expect(menu).toHaveTextContent("Delete user");
    // ZERO presentation modes and ZERO unauthorized actions in DOM
    expect(menu).not.toHaveTextContent(/Side Sheet|Full Page|Split View|Expanded Row|Dialog/i);
    expect(menu).not.toHaveTextContent("Forbidden Admin Action");

    // Ineligible action has aria-describedby pointing to localized reason OUTSIDE role="menu"
    const archiveItem = screen.getByTestId("record-action-archive");
    expect(archiveItem).toHaveAttribute("aria-disabled", "true");
    const describedId = archiveItem.getAttribute("aria-describedby");
    expect(describedId).toBeTruthy();
    const reasonEl = document.getElementById(describedId!);
    expect(reasonEl).toHaveTextContent("Active assignments must be reassigned first.");
    expect(menu.contains(reasonEl)).toBe(false);

    // Clicking View details invokes exact semantic view handler
    fireEvent.click(screen.getByTestId("record-action-view-details"));
    expect(onView).toHaveBeenCalledWith(record);

    // Re-open and trigger destructive Delete -> opens ConfirmationDialog (0 window.confirm calls)
    fireEvent.keyDown(trigger, { key: "Enter" });
    fireEvent.click(await screen.findByTestId("record-action-delete"));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(await screen.findByText("Delete Omar Hassan?")).toBeInTheDocument();
  });

  it("renders Split View on desktop, falls back non-destructively to Side Sheet on narrow width, restores Split View on widen, and preserves focus on close", () => {
    const splitPrefs: RecordDisplayPreferencesState = updateRegistryRecordOverride(
      createDefaultRecordDisplayPreferences(),
      "identity.customer-accounts",
      { viewMode: "split_view" },
    );

    function Harness({ width }: { width: number }) {
      const [active, setActive] = useState<SampleRecord | null>({ id: "u-1", name: "Omar Hassan" });
      const triggerRef = useRef<HTMLButtonElement>(null);

      return (
        <RecordExperienceHost
          collection={
            <button
              ref={triggerRef}
              type="button"
              data-testid="row-open-btn"
              onClick={() => setActive({ id: "u-1", name: "Omar Hassan" })}
            >
              Omar Hassan
            </button>
          }
          activeRecord={active}
          activeRecordId={active?.id}
          activeRecordTitle={active?.name}
          intent="view"
          capability={USERS_CAP}
          preferences={splitPrefs}
          containerWidthOverride={width}
          onRequestClose={() => setActive(null)}
          returnFocusRef={triggerRef}
          renderRecordContent={({ record }) => <div data-testid="detail-body">{record.name}</div>}
        />
      );
    }

    // 1. Desktop (1440px): renders non-stacking Split View
    const { rerender } = render(<Harness width={1440} />);
    expect(screen.getByTestId("record-host-split-view")).toBeInTheDocument();
    expect(screen.getByTestId("record-experience-host")).toHaveAttribute(
      "data-resolved-mode",
      "split_view",
    );

    // 2. Narrow tablet (768px): falls back to Side Sheet with non-writing notice
    rerender(<Harness width={768} />);
    expect(screen.queryByTestId("record-host-split-view")).not.toBeInTheDocument();
    expect(screen.getByTestId("record-host-side-sheet-body")).toHaveTextContent("Omar Hassan");
    expect(screen.getByTestId("record-host-fallback-notice")).toBeInTheDocument();
    expect(splitPrefs.registries["identity.customer-accounts"]?.viewMode).toBe("split_view");

    // 3. Desktop widen (1440px): immediately restores Split View and focus returns to row trigger on close
    rerender(<Harness width={1440} />);
    expect(screen.getByTestId("record-host-split-view")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("record-host-split-close"));
    expect(screen.queryByTestId("record-host-split-view")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByTestId("row-open-btn"));
  });

  it("supports Dialog, Expanded Row, Full-Page escalation on overlay depth >= 2, and Edit-only full-page host transfer", () => {
    const onNavigateFullPage = vi.fn();
    const onTransferEdit = vi.fn();
    const record: SampleRecord = { id: "u-9", name: "Layla Nasser" };

    // 1. Edit in Side Sheet exposes "Continue in full page" transfer button (Amendment A:9)
    const { rerender } = render(
      <RecordExperienceHost
        collection={<div>Grid</div>}
        activeRecord={record}
        activeRecordId={record.id}
        activeRecordTitle={record.name}
        intent="edit"
        capability={USERS_CAP}
        preferences={createDefaultRecordDisplayPreferences()}
        containerWidthOverride={1440}
        onRequestClose={vi.fn()}
        onNavigateFullPage={onNavigateFullPage}
        onTransferEditToFullPage={onTransferEdit}
        renderRecordContent={() => <div>Edit Form</div>}
      />,
    );
    const transferBtn = screen.getByTestId("record-edit-transfer-full-page");
    fireEvent.click(transferBtn);
    expect(onTransferEdit).toHaveBeenCalledWith(record);

    // 2. View in Side Sheet NEVER exposes the edit host-transfer button
    rerender(
      <RecordExperienceHost
        collection={<div>Grid</div>}
        activeRecord={record}
        activeRecordId={record.id}
        activeRecordTitle={record.name}
        intent="view"
        capability={USERS_CAP}
        preferences={createDefaultRecordDisplayPreferences()}
        containerWidthOverride={1440}
        onRequestClose={vi.fn()}
        onNavigateFullPage={onNavigateFullPage}
        onTransferEditToFullPage={onTransferEdit}
        renderRecordContent={() => <div>View Body</div>}
      />,
    );
    expect(screen.queryByTestId("record-edit-transfer-full-page")).not.toBeInTheDocument();

    // 3. Expanded Row host
    const expandedPrefs = updateRegistryRecordOverride(
      createDefaultRecordDisplayPreferences(),
      "identity.customer-accounts",
      { viewMode: "expanded_row" },
    );
    rerender(
      <RecordExperienceHost
        collection={<div>Grid</div>}
        activeRecord={record}
        activeRecordId={record.id}
        activeRecordTitle={record.name}
        intent="view"
        capability={USERS_CAP}
        preferences={expandedPrefs}
        containerWidthOverride={1200}
        onRequestClose={vi.fn()}
        renderRecordContent={() => <div>Expanded Body</div>}
      />,
    );
    expect(screen.getByTestId("record-host-expanded-row")).toHaveTextContent("Expanded Body");

    // 4. Overlay depth >= 2 escalates cleanly to canonical full_page route handoff
    rerender(
      <RecordExperienceHost
        collection={<div>Grid</div>}
        activeRecord={record}
        activeRecordId={record.id}
        activeRecordTitle={record.name}
        intent="view"
        capability={USERS_CAP}
        preferences={createDefaultRecordDisplayPreferences()}
        containerWidthOverride={1440}
        overlayDepth={2}
        onRequestClose={vi.fn()}
        onNavigateFullPage={onNavigateFullPage}
        renderRecordContent={() => <div>Escalated</div>}
      />,
    );
    expect(onNavigateFullPage).toHaveBeenCalledWith(record, "/customer-accounts/u-9");
  });

  it("binds pending confirmation strictly to the originating record and distinguishes records when activeRecordId is omitted", async () => {
    const onDelete = vi.fn();
    const recordA: SampleRecord = { id: "u-a", name: "Record A" };
    const recordB: SampleRecord = { id: "u-b", name: "Record B" };

    const deleteActions: RecordActionDescriptor<SampleRecord>[] = [
      {
        id: "archive-confirm",
        label: "Archive Record",
        kind: "workflow",
        requiresConfirmation: true,
        confirmationTitle: "Confirm archive",
        onExecute: onDelete,
      },
    ];

    const { rerender } = render(<RecordActionBar record={recordA} actions={deleteActions} />);
    fireEvent.click(screen.getByTestId("record-bar-action-archive-confirm"));
    expect(await screen.findByText("Confirm archive")).toBeInTheDocument();

    // Record prop changes from A to B while confirmation dialog is open -> confirm MUST still target Record A!
    rerender(<RecordActionBar record={recordB} actions={deleteActions} />);
    fireEvent.click(screen.getByRole("button", { name: "Archive Record" }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith(recordA);

    // Switching activeRecord without activeRecordId in full_page mode dispatches for both distinct records
    const onNavigate = vi.fn();
    const fullPagePrefs = updateRegistryRecordOverride(
      createDefaultRecordDisplayPreferences(),
      "identity.customer-accounts",
      { viewMode: "full_page" },
    );
    const { rerender: rerenderHost } = render(
      <RecordExperienceHost
        collection={<div>Grid</div>}
        activeRecord={recordA}
        intent="view"
        capability={USERS_CAP}
        preferences={fullPagePrefs}
        containerWidthOverride={1440}
        onRequestClose={vi.fn()}
        onNavigateFullPage={onNavigate}
        renderRecordContent={() => null}
      />,
    );
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenLastCalledWith(recordA, null);

    rerenderHost(
      <RecordExperienceHost
        collection={<div>Grid</div>}
        activeRecord={recordB}
        intent="view"
        capability={USERS_CAP}
        preferences={fullPagePrefs}
        containerWidthOverride={1440}
        onRequestClose={vi.fn()}
        onNavigateFullPage={onNavigate}
        renderRecordContent={() => null}
      />,
    );
    expect(onNavigate).toHaveBeenCalledTimes(2);
    expect(onNavigate).toHaveBeenLastCalledWith(recordB, null);
  });

  it("isolates mixed-script record titles inside <bdi> across split, expanded, side-sheet, and dialog hosts", () => {
    mockDirection = "rtl";
    const mixedTitle = "Al-Ahly نادي #2026-A";
    const record: SampleRecord = { id: "u-bidi", name: mixedTitle };

    const modes = ["split_view", "expanded_row", "side_sheet", "dialog"] as const;
    for (const viewMode of modes) {
      const prefs = updateRegistryRecordOverride(
        createDefaultRecordDisplayPreferences(),
        USERS_CAP.registryKey,
        { viewMode },
      );
      const { unmount } = render(
        <RecordExperienceHost
          collection={<div>Grid</div>}
          activeRecord={record}
          activeRecordId={record.id}
          activeRecordTitle={record.name}
          intent="view"
          capability={USERS_CAP}
          preferences={prefs}
          containerWidthOverride={1440}
          onRequestClose={vi.fn()}
          renderRecordContent={() => <div>Body</div>}
        />,
      );
      expect(screen.getByTestId("record-experience-host")).toHaveAttribute(
        "data-resolved-mode",
        viewMode,
      );
      const bdiMatches = screen
        .getAllByText(mixedTitle)
        .filter((el) => el.tagName.toLowerCase() === "bdi");
      expect(bdiMatches.length, `${viewMode} visible title uses <bdi>`).toBeGreaterThan(0);
      unmount();
    }
  });
});
