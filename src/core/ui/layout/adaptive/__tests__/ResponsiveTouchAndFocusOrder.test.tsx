import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = resolve(__dirname, "../../../../..");

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath.replace(/^src\//, "")), "utf8");
}

describe("SCRIPE-828 Responsive Touch-Floor, Banner Offset & Focus-Order Contracts", () => {
  it("HB-01: keeps HubFilterBar strictly before Favorites in both DOM order and CSS grid areas", () => {
    const viewSource = readRepoFile(
      "src/modules/shared/home/presentation/views/WorkspaceHubView.tsx",
    );
    const filtersIdx = viewSource.indexOf("<HubFilterBar");
    const favoritesIdx = viewSource.indexOf("styles.areaFavorites");
    const titleIdx = viewSource.indexOf("styles.areaTitle");
    const gridIdx = viewSource.indexOf("styles.areaGrid");

    expect(filtersIdx).toBeGreaterThan(-1);
    expect(favoritesIdx).toBeGreaterThan(filtersIdx);
    expect(titleIdx).toBeGreaterThan(favoritesIdx);
    expect(gridIdx).toBeGreaterThan(titleIdx);

    const hubCss = readRepoFile(
      "src/modules/shared/home/presentation/components/hub/adaptive-hub.module.css",
    );
    const desktopAreasMatch = hubCss.match(/\.hubStage\s*\{[\s\S]*?grid-template-areas:([^;]+);/);
    expect(desktopAreasMatch?.[1]).toBeDefined();
    const areaTokens = desktopAreasMatch![1];
    expect(areaTokens.indexOf('"filters filters"')).toBeLessThan(
      areaTokens.indexOf('"favorites favorites"'),
    );
    expect(areaTokens.indexOf('"favorites favorites"')).toBeLessThan(
      areaTokens.indexOf('"title title"'),
    );
  });

  it("HB-04: enforces 44px touch floor on Hub favorites controls under <=1180px and coarse pointer", () => {
    const hubCss = readRepoFile(
      "src/modules/shared/home/presentation/components/hub/adaptive-hub.module.css",
    );
    expect(hubCss).toContain("@media (max-width: 1180px), (hover: none) and (pointer: coarse)");
    expect(hubCss).toMatch(/\.favoriteOpenBtn\s*\{[^}]*min-height:\s*44px/);
    expect(hubCss).toMatch(/\.favoritesToggleBtn\s*\{[^}]*min-height:\s*44px/);
  });

  it("HB-02 / HB-03 / HB-06: preserves 44px touch floor and 320px row fit in HubTopbar and popovers", () => {
    const topbarSource = readRepoFile(
      "src/modules/shared/home/presentation/components/HubTopbar.tsx",
    );
    expect(topbarSource).toContain("min-[1181px]:h-9");
    expect(topbarSource).toContain("[@media(hover:none)_and_(pointer:coarse)]:min-h-[44px]");
    expect(topbarSource).toContain('data-testid="hub-mobile-context-switch-btn"');
    expect(topbarSource).toContain("hidden min-[390px]:inline-flex");
    expect(topbarSource).toContain("hidden min-[430px]:inline-flex");

    const notificationsSource = readRepoFile(
      "src/modules/shared/home/presentation/components/HubNotificationsPopover.tsx",
    );
    expect(notificationsSource).toContain("[@media(hover:none)_and_(pointer:coarse)]:min-h-[44px]");

    const activitySource = readRepoFile(
      "src/modules/shared/home/presentation/components/HubActivityPopover.tsx",
    );
    expect(activitySource).toContain("[@media(hover:none)_and_(pointer:coarse)]:min-h-[44px]");
  });

  it("SH-02: anchors tablet drawer below both topbar and active tenant/impersonation banner", () => {
    const shellCss = readRepoFile("src/core/ui/layout/adaptive/adaptive-shell.module.css");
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

  it("SH-01 / SH-03: enforces 44px touch floor across AdaptiveTopbar and shell controls", () => {
    const topbarSource = readRepoFile("src/core/ui/layout/adaptive/AdaptiveTopbar.tsx");
    expect(topbarSource.match(/max-\[1180px\]:min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(4);

    const shellCss = readRepoFile("src/core/ui/layout/adaptive/adaptive-shell.module.css");
    expect(shellCss).toContain("@media (max-width: 1180px), (hover: none) and (pointer: coarse)");
    for (const selector of [
      ".topActionsCluster button",
      ".collapseToggle",
      ".railItemBtn",
      ".workspaceTrigger",
      ".focusExitBtn",
      ".drillBackBtn",
      ".flyoutOption",
      ".wsSearchInput",
      ".navItem",
      ".navParentBtn",
    ]) {
      expect(shellCss).toContain(selector);
    }
  });

  it("RE-01 / RE-02: enforces 44px touch floor on portalled RecordActionMenu items and recovery buttons", () => {
    const menuSource = readRepoFile("src/core/record-experience/RecordActionMenu.tsx");
    expect(menuSource.match(/max-\[1180px\]:min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(2);
    expect(
      menuSource.match(/\[@media\(hover:none\)_and_\(pointer:coarse\)\]:min-h-\[44px\]/g)?.length,
    ).toBeGreaterThanOrEqual(2);

    const recCss = readRepoFile("src/core/record-experience/record-experience.module.css");
    expect(recCss).toContain(".errorBox button");
    expect(recCss).toContain(".conflictBanner button");
    expect(recCss).toContain(".deniedBox button");
  });
});
