import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = resolve(__dirname, "../../../../..");

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath.replace(/^src\//, "")), "utf8");
}

describe("SCRIPE-828 Responsive Touch-Floor, Banner Offset & Focus-Order Contracts", () => {
  it("HB-01: preserves V05.1 desktop layout and aligns narrow DOM/visual order via matchMedia", () => {
    const viewSource = readRepoFile(
      "src/modules/shared/home/presentation/views/WorkspaceHubView.tsx",
    );
    expect(viewSource).toContain('const NARROW_HUB_MEDIA_QUERY = "(max-width: 1180px)"');
    expect(viewSource).toContain("useSyncExternalStore");
    const narrowFiltersIdx = viewSource.indexOf("{isNarrowHub && unlockedWorkspaces.length > 0");
    const favoritesIdx = viewSource.indexOf("styles.areaFavorites");
    const titleIdx = viewSource.indexOf("styles.areaTitle");
    const desktopFiltersIdx = viewSource.indexOf("{!isNarrowHub && unlockedWorkspaces.length > 0");
    const gridIdx = viewSource.indexOf("styles.areaGrid");

    expect(narrowFiltersIdx).toBeGreaterThan(-1);
    expect(favoritesIdx).toBeGreaterThan(narrowFiltersIdx);
    expect(titleIdx).toBeGreaterThan(favoritesIdx);
    expect(desktopFiltersIdx).toBeGreaterThan(titleIdx);
    expect(gridIdx).toBeGreaterThan(desktopFiltersIdx);

    const hubCss = readRepoFile(
      "src/modules/shared/home/presentation/components/hub/adaptive-hub.module.css",
    );
    const desktopAreasMatch = hubCss.match(/\.hubStage\s*\{[\s\S]*?grid-template-areas:([^;]+);/);
    expect(desktopAreasMatch?.[1]).toBeDefined();
    const areaTokens = desktopAreasMatch![1];
    expect(areaTokens.indexOf('"favorites favorites"')).toBeLessThan(
      areaTokens.indexOf('"title filters"'),
    );
    expect(areaTokens.indexOf('"title filters"')).toBeLessThan(areaTokens.indexOf('"grid grid"'));

    const narrowStart = hubCss.indexOf("@media (max-width: 1180px) {");
    const touchStart = hubCss.indexOf(
      "@media (max-width: 1180px), (hover: none) and (pointer: coarse) {",
    );
    expect(narrowStart).toBeGreaterThan(-1);
    expect(touchStart).toBeGreaterThan(narrowStart);
    const narrowBlock = hubCss.slice(narrowStart, touchStart);
    expect(narrowBlock.indexOf('"filters"')).toBeLessThan(narrowBlock.indexOf('"favorites"'));
    expect(narrowBlock.indexOf('"favorites"')).toBeLessThan(narrowBlock.indexOf('"title"'));
  });

  it("HB-04: enforces 44px touch floor on Hub favorites controls without collapsing wide coarse layouts", () => {
    const hubCss = readRepoFile(
      "src/modules/shared/home/presentation/components/hub/adaptive-hub.module.css",
    );
    const touchStart = hubCss.indexOf(
      "@media (max-width: 1180px), (hover: none) and (pointer: coarse) {",
    );
    expect(touchStart).toBeGreaterThan(-1);
    const touchBlock = hubCss.slice(touchStart, hubCss.indexOf("@media (max-width: 899px)"));
    expect(touchBlock).toMatch(/\.favoritePinBtn\s*\{[^}]*min-height:\s*44px/);
    expect(touchBlock).toMatch(/\.favoriteOpenBtn\s*\{[^}]*min-height:\s*44px/);
    expect(touchBlock).toMatch(/\.favoritesToggleBtn\s*\{[^}]*min-height:\s*44px/);
    expect(touchBlock).not.toContain(".workspaceGrid");
    expect(touchBlock).not.toContain(".hubStage");
  });

  it("HB-02 / HB-03 / HB-06: preserves 44px touch floor, mobile activity access, and 320px/480px row fit", () => {
    const topbarSource = readRepoFile(
      "src/modules/shared/home/presentation/components/HubTopbar.tsx",
    );
    expect(topbarSource).toContain("min-[1181px]:h-9");
    expect(topbarSource).toContain("sm:max-w-[280px] sm:shrink sm:px-2.5");
    expect(topbarSource).toContain("[@media(hover:none)_and_(pointer:coarse)]:min-h-[44px]");
    expect(topbarSource).toContain('data-testid="hub-mobile-context-switch-btn"');
    expect(topbarSource).toContain("hidden min-[390px]:inline-flex");
    expect(topbarSource).toContain('triggerTestId="hub-mobile-activity-trigger"');
    expect(topbarSource).toContain("hidden min-[480px]:inline-flex");
    expect(topbarSource).toContain("min-[480px]:hidden");
    expect(topbarSource).toContain('buttonClassName="min-h-[44px] min-[1181px]:h-7');
    expect(topbarSource).toContain('[data-testid="hub-activity-popover"]');

    const pillSource = readRepoFile("src/core/ui/layout/shared/topbar-context-pill.tsx");
    expect(pillSource).toContain("buttonClassName?: string;");
    expect(pillSource).toContain("buttonClassName,");

    const notificationsSource = readRepoFile(
      "src/modules/shared/home/presentation/components/HubNotificationsPopover.tsx",
    );
    expect(notificationsSource).toContain("[@media(hover:none)_and_(pointer:coarse)]:min-h-[44px]");

    const activitySource = readRepoFile(
      "src/modules/shared/home/presentation/components/HubActivityPopover.tsx",
    );
    expect(activitySource).toContain("[@media(hover:none)_and_(pointer:coarse)]:min-h-[44px]");
    expect(activitySource).toContain('triggerTestId = "hub-activity-trigger"');
  });

  it("SH-02: anchors tablet drawer below both topbar and active tenant/impersonation banner", () => {
    const shellCss = readRepoFile(
      "src/core/ui/layout/scripe-main-layout/scripe-main-layout.module.css",
    );
    expect(shellCss).toContain(
      "inset-block-start: calc(var(--adaptive-top-h) + var(--tenant-banner-height, 0px));",
    );
    expect(shellCss).toContain(
      "inset-block: calc(var(--adaptive-top-h) + var(--tenant-banner-height, 0px)) 0;",
    );
    expect(shellCss).toContain(
      "height: calc(100dvh - var(--adaptive-top-h) - var(--tenant-banner-height, 0px));",
    );
    expect(shellCss).toContain(
      "max-block-size: calc(100dvh - var(--adaptive-top-h) - var(--tenant-banner-height, 0px));",
    );
  });

  it("SH-01 / SH-03: enforces inclusive <=1180px 44px touch floor across AdaptiveTopbar and shell controls", () => {
    const topbarSource = readRepoFile("src/core/ui/layout/scripe-main-layout/AdaptiveTopbar.tsx");
    expect(topbarSource).not.toContain("max-[1180px]:");
    expect(
      topbarSource.match(/\[@media\(max-width:1180px\)\]:min-h-\[44px\]/g)?.length,
    ).toBeGreaterThanOrEqual(4);

    const shellCss = readRepoFile(
      "src/core/ui/layout/scripe-main-layout/scripe-main-layout.module.css",
    );
    const touchBlock = shellCss.slice(
      shellCss.indexOf("@media (max-width: 1180px), (hover: none) and (pointer: coarse)"),
      shellCss.indexOf("@media (max-width: 360px)"),
    );
    for (const selector of [
      ".topActionsCluster button",
      ".collapseToggle",
      ".railItemBtn",
      ".workspaceTrigger",
      ".contextTrigger",
      ".contextIndicator",
      ".searchTrigger",
      ".focusExitBtn",
      ".drillBackBtn",
      ".flyoutOption",
      ".wsSearchInput",
      ".navItem",
      ".navParentBtn",
      ".linkedParentRow .navItem",
      ".navChildren .navItem",
      ".navChildren .navParentBtn",
    ]) {
      expect(touchBlock).toContain(selector);
    }
  });

  it("RE-01 / RE-02: enforces inclusive <=1180px 44px touch floor on portalled RecordActionMenu items and recovery buttons", () => {
    const menuSource = readRepoFile("src/core/record-experience/RecordActionMenu.tsx");
    expect(menuSource).not.toContain("max-[1180px]:");
    expect(
      menuSource.match(/\[@media\(max-width:1180px\)\]:min-h-\[44px\]/g)?.length,
    ).toBeGreaterThanOrEqual(2);
    expect(
      menuSource.match(/\[@media\(hover:none\)_and_\(pointer:coarse\)\]:min-h-\[44px\]/g)?.length,
    ).toBeGreaterThanOrEqual(2);

    const recCss = readRepoFile("src/core/record-experience/record-experience.module.css");
    expect(recCss).not.toContain(".errorBox button");
    expect(recCss).toContain(".conflictBanner button");
    expect(recCss).toContain(".deniedBox button");
  });

  it("SH-04: keeps tablet rail drawer toggle, truncates ancestor breadcrumbs, and skips locked user workspaces", () => {
    const sidebarSource = readRepoFile("src/core/ui/layout/scripe-main-layout/AdaptiveSidebar.tsx");
    expect(sidebarSource).toContain(
      "const showCollapseToggle = isDrawer || isRail || canCollapseSidebar;",
    );

    const shellCss = readRepoFile(
      "src/core/ui/layout/scripe-main-layout/scripe-main-layout.module.css",
    );
    expect(shellCss).toMatch(
      /\.breadcrumbLink\s*\{[^}]*flex:\s*0 1 auto;[^}]*text-overflow:\s*ellipsis;/,
    );
    expect(shellCss).toMatch(/\.breadcrumbHomeLink\s*\{[^}]*flex:\s*none;/);

    const layoutSource = readRepoFile("src/core/ui/layout/scripe-main-layout/ScripeMainLayout.tsx");
    expect(layoutSource).toContain(
      "className={cn(styles.breadcrumbLink, styles.breadcrumbHomeLink)}",
    );

    const transitionSource = readRepoFile("src/core/ui/layout/shared/use-workspace-transition.ts");
    expect(transitionSource).toContain(".filter((ws) => ws.isOperationalUserWorkspace && !ws.isLocked)");
  });

  it("QA-835-12 / QA-835-05: folds tenant context below 380px and keeps SC 2.5.3 accessible names aligned", () => {
    const shellCss = readRepoFile(
      "src/core/ui/layout/scripe-main-layout/scripe-main-layout.module.css",
    );
    const narrow380Start = shellCss.indexOf("@media (max-width: 380px)");
    expect(narrow380Start).toBeGreaterThan(-1);
    const narrow380Block = shellCss.slice(narrow380Start, shellCss.indexOf("/* ── Reduced Motion"));
    expect(narrow380Block).toContain(".contextTrigger");
    expect(narrow380Block).toContain(".contextIndicator");
    expect(narrow380Block).toContain("display: none;");

    const topbarSource = readRepoFile("src/core/ui/layout/scripe-main-layout/AdaptiveTopbar.tsx");
    expect(topbarSource).toContain('data-testid="adaptive-mobile-context-trigger"');
    expect(topbarSource).toContain('data-testid="adaptive-mobile-context-indicator"');
    expect(topbarSource).toContain('<kbd className={styles.searchKbd} aria-hidden="true">');
    expect(topbarSource).toContain("aria-label={`${orgLabel} ${orgRoleMeta}`}");

    const switcherSource = readRepoFile(
      "src/core/ui/layout/scripe-main-layout/AdaptiveWorkspaceSwitcher.tsx",
    );
    expect(switcherSource).toContain(
      'aria-label={`${activeLabel} — ${t("chrome.adaptiveShell.switchWorkspace")}`}',
    );
  });
});
