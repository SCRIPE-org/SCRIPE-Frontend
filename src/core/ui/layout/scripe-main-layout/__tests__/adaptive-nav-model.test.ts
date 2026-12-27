import { describe, expect, it } from "vitest";
import {
  buildAdaptiveNavTree,
  findAdaptiveNodeById,
  findFirstNavigableHref,
  isObsoleteNavigationItem,
  resolveAdaptiveActiveRoute,
  resolveAdaptiveBreadcrumbs,
  resolveAdaptivePrimaryUserKey,
  resolveAdaptiveWorkspaceHomeHref,
  type AdaptiveMenuSourceNode,
} from "../adaptive-nav-model";
import { formatBreadcrumbEntityDetailsLabel } from "@core/ui/layout/shared/breadcrumb-entity-label";

const SAMPLE_USER_TREE: AdaptiveMenuSourceNode[] = [
  {
    id: "overview",
    slug: "overview",
    nameEn: "Overview",
    nameAr: "نظرة عامة",
    href: "/overview",
    icon: "LayoutDashboard",
    order: 1,
    children: [],
  },
  {
    id: "section-platform",
    slug: "platform-section",
    nameEn: "Platform Governance",
    nameAr: "حوكمة المنصة",
    href: null,
    resource: "section-heading",
    order: 2,
    children: [],
  },
  {
    id: "identity-group",
    slug: "identity-access",
    nameEn: "Identity & Access",
    nameAr: "الهوية والصلاحيات",
    href: "#",
    icon: "ShieldCheck",
    order: 3,
    children: [
      {
        id: "users",
        slug: "users",
        nameEn: "Users",
        nameAr: "المستخدمون",
        href: "/user/users",
        icon: "Users",
        order: 1,
        children: [],
      },
      {
        id: "roles",
        slug: "roles",
        nameEn: "Roles",
        nameAr: "الأدوار",
        href: "/user/roles",
        icon: "KeyRound",
        order: 2,
        children: [],
      },
    ],
  },
  {
    id: "org-linked",
    slug: "organization",
    nameEn: "Organization",
    nameAr: "المؤسسة",
    href: "/organization",
    icon: "Building2",
    order: 4,
    children: [
      {
        id: "org-teams",
        slug: "teams",
        nameEn: "Teams",
        nameAr: "الفرق",
        href: "/organization/teams",
        icon: "Users",
        order: 1,
        children: [],
      },
      {
        id: "org-branches",
        slug: "branches",
        nameEn: "Branches",
        nameAr: "الفروع",
        href: "/organization/branches",
        icon: "GitBranch",
        order: 2,
        children: [],
      },
    ],
  },
  {
    id: "hrms-root",
    slug: "hrms",
    nameEn: "HR Management",
    nameAr: "الموارد البشرية",
    href: "/hrms/overview",
    icon: "Briefcase",
    order: 5,
    children: [
      {
        id: "hrms-payroll",
        slug: "payroll",
        nameEn: "Payroll",
        nameAr: "الرواتب",
        href: null,
        icon: "Wallet",
        order: 1,
        children: [
          {
            id: "hrms-payroll-runs",
            slug: "payroll-runs",
            nameEn: "Payroll Runs",
            nameAr: "دورات الرواتب",
            href: "/hrms/payroll/runs",
            icon: "Calendar",
            order: 1,
            children: [],
          },
          {
            id: "hrms-payroll-structures",
            slug: "salary-structures",
            nameEn: "Salary Structures",
            nameAr: "هياكل الرواتب",
            href: "/hrms/payroll/structures",
            icon: "Layers",
            order: 2,
            children: [],
          },
        ],
      },
    ],
  },
  {
    id: "obsolete-customization",
    slug: "customization",
    nameEn: "Customization",
    nameAr: "التخصيص",
    href: "/customization/branding",
    icon: "Sliders",
    order: 6,
    children: [],
  },
];

describe("adaptive-nav-model — SCRIPE-823 Navigation Tree & Ancestor Resolution", () => {
  it("classifies all 5 V04 S02 node kinds and excludes obsolete Customization (EX-01)", () => {
    const tree = buildAdaptiveNavTree(SAMPLE_USER_TREE, { language: "en" });

    expect(tree.map((n) => n.id)).toEqual([
      "overview",
      "section-platform",
      "identity-group",
      "org-linked",
      "hrms-root",
    ]);

    expect(findAdaptiveNodeById(tree, "overview")?.kind).toBe("page");
    expect(findAdaptiveNodeById(tree, "section-platform")?.kind).toBe("section-heading");
    expect(findAdaptiveNodeById(tree, "identity-group")?.kind).toBe("group");
    expect(findAdaptiveNodeById(tree, "org-linked")?.kind).toBe("linked-parent");
    expect(findAdaptiveNodeById(tree, "hrms-root")?.kind).toBe("drill-down");
    expect(findAdaptiveNodeById(tree, "hrms-root")?.supportsDrillDown).toBe(true);
    expect(findAdaptiveNodeById(tree, "obsolete-customization")).toBeNull();
  });

  it("enforces authorization strictly independent of visual grouping (UX-DEC-06-A)", () => {
    const restrictedParentTree: AdaptiveMenuSourceNode[] = [
      {
        id: "finance-parent",
        slug: "finance",
        nameEn: "Finance",
        nameAr: "المالية",
        href: "/finance",
        actions: { canView: false }, // Parent itself denied!
        order: 1,
        children: [
          {
            id: "finance-invoices",
            slug: "invoices",
            nameEn: "Invoices",
            nameAr: "الفواتير",
            href: "/finance/invoices",
            actions: { canView: true }, // Authorized child MUST stay accessible!
            order: 1,
            children: [],
          },
          {
            id: "finance-ledger",
            slug: "ledger",
            nameEn: "General Ledger",
            nameAr: "دفتر الأستاذ",
            href: "/finance/ledger",
            actions: { canView: false },
            order: 2,
            children: [],
          },
        ],
      },
      {
        id: "empty-denied-group",
        slug: "audit",
        nameEn: "Audit",
        nameAr: "التدقيق",
        href: null,
        order: 2,
        children: [
          {
            id: "audit-logs",
            slug: "audit-logs",
            nameEn: "Audit Logs",
            nameAr: "سجلات التدقيق",
            href: "/audit/logs",
            actions: { canView: false },
            order: 1,
            children: [],
          },
        ],
      },
    ];

    const tree = buildAdaptiveNavTree(restrictedParentTree, {
      language: "en",
      canAccessRoute: (href) => href === "/finance/invoices",
    });

    // Empty unauthorized group is pruned completely
    expect(tree).toHaveLength(1);

    // Finance parent degrades cleanly from linked-parent to group-only (own href dropped)
    // while keeping authorized child `/finance/invoices` intact!
    const financeNode = tree[0];
    expect(financeNode.id).toBe("finance-parent");
    expect(financeNode.kind).toBe("group");
    expect(financeNode.href).toBeNull();
    expect(financeNode.children.map((c) => c.id)).toEqual(["finance-invoices"]);
    expect(findFirstNavigableHref(financeNode)).toBe("/finance/invoices");
  });

  it("resolves exact and deep-link F5 active ancestors and auto-hydrates contextual drill-down", () => {
    const tree = buildAdaptiveNavTree(SAMPLE_USER_TREE, { language: "en" });

    // Exact match inside deep HRMS drill-down tree
    const deepExact = resolveAdaptiveActiveRoute(tree, "/hrms/payroll/runs");
    expect(deepExact.activeNodeId).toBe("hrms-payroll-runs");
    expect(deepExact.ancestorIds).toEqual(["hrms-root", "hrms-payroll", "hrms-payroll-runs"]);
    expect(deepExact.expandedGroupIds).toEqual(["hrms-root", "hrms-payroll"]);
    expect(deepExact.drillDownNodeId).toBe("hrms-root");

    // Deep detail URL with GUID suffix (F5 refresh on detail page)
    const detailGuid = resolveAdaptiveActiveRoute(
      tree,
      "/hrms/payroll/runs/550e8400-e29b-41d4-a716-446655440000",
    );
    expect(detailGuid.activeNodeId).toBe("hrms-payroll-runs");
    expect(detailGuid.drillDownNodeId).toBe("hrms-root");

    // Boundary safety: `/user/users-archive` must NOT match `/user/users`
    const siblingPrefix = resolveAdaptiveActiveRoute(tree, "/user/users-archive");
    expect(siblingPrefix.activeNodeId).toBeNull();
    expect(siblingPrefix.ancestorIds).toEqual([]);

    // Linked parent exact match highlights parent without false child match
    const parentExact = resolveAdaptiveActiveRoute(tree, "/organization");
    expect(parentExact.activeNodeId).toBe("org-linked");
    expect(parentExact.ancestorIds).toEqual(["org-linked"]);
    expect(parentExact.expandedGroupIds).toEqual([]);
  });

  it("resolves localized Arabic labels and breadcrumbs including detail IDs and overrides", () => {
    const tree = buildAdaptiveNavTree(SAMPLE_USER_TREE, { language: "ar" });
    const route = resolveAdaptiveActiveRoute(
      tree,
      "/user/users/550e8400-e29b-41d4-a716-446655440000",
    );

    const crumbs = resolveAdaptiveBreadcrumbs({
      workspaceLabel: "الإدارة",
      workspaceHref: "/overview",
      activeRoute: route,
      pathname: "/user/users/550e8400-e29b-41d4-a716-446655440000",
      fallbackDetailsLabel: "التفاصيل",
    });

    expect(crumbs.map((c) => c.label)).toEqual([
      "الإدارة",
      "الهوية والصلاحيات",
      "المستخدمون",
      "التفاصيل",
    ]);
    expect(crumbs[crumbs.length - 1]?.isCurrent).toBe(true);
    expect(crumbs[0]?.href).toBe("/overview");

    // Custom breadcrumb override takes precedence on leaf
    const overridden = resolveAdaptiveBreadcrumbs({
      workspaceLabel: "Operations",
      workspaceHref: "/overview",
      activeRoute: resolveAdaptiveActiveRoute(
        buildAdaptiveNavTree(SAMPLE_USER_TREE, { language: "en" }),
        "/user/roles/edit",
      ),
      pathname: "/user/roles/edit",
      breadcrumbOverride: "Platform User Role",
    });
    expect(overridden[overridden.length - 1]?.label).toBe("Platform User Role");
  });

  it("promotes authorized children beneath retired destinations while filtering retired descendants", () => {
    const retiredParentTree: AdaptiveMenuSourceNode[] = [
      {
        id: "retired-customization",
        slug: "customization",
        nameEn: "Customization",
        nameAr: "التخصيص",
        href: "/customization",
        order: 1,
        children: [
          {
            id: "authorized-branding",
            slug: "branding",
            nameEn: "Branding",
            nameAr: "الهوية البصرية",
            href: "/settings/branding",
            order: 1,
            children: [],
          },
          {
            id: "retired-theme",
            slug: "theme",
            nameEn: "Theme",
            nameAr: "السمة",
            href: "/customization/theme",
            order: 2,
            children: [],
          },
        ],
      },
    ];

    const tree = buildAdaptiveNavTree(retiredParentTree, { language: "en" });
    expect(tree.map((n) => n.id)).toEqual(["authorized-branding"]);
    expect(tree[0]?.href).toBe("/settings/branding");
    expect(tree[0]?.depth).toBe(0);
    expect(tree[0]?.parentId).toBeNull();
  });

  it("deduplicates workspace breadcrumb by destination identity and appends page leaf for unmatched routes", () => {
    const financeTree = buildAdaptiveNavTree(
      [
        {
          id: "fin-linked",
          slug: "finance",
          nameEn: "Finance",
          nameAr: "المالية",
          href: "/finance",
          order: 1,
          children: [
            {
              id: "fin-invoices",
              slug: "invoices",
              nameEn: "Invoices",
              nameAr: "الفواتير",
              href: "/finance/invoices",
              order: 1,
              children: [],
            },
          ],
        },
      ],
      { language: "en" },
    );

    const route = resolveAdaptiveActiveRoute(financeTree, "/finance/invoices");
    const crumbs = resolveAdaptiveBreadcrumbs({
      workspaceLabel: "Finance",
      workspaceHref: "/finance/overview",
      activeRoute: route,
      pathname: "/finance/invoices",
    });
    // Workspace (/finance/overview) AND same-named linked parent (/finance) both preserved
    expect(crumbs.map((c) => ({ label: c.label, href: c.href }))).toEqual([
      { label: "Finance", href: "/finance/overview" },
      { label: "Finance", href: "/finance" },
      { label: "Invoices", href: "/finance/invoices" },
    ]);

    // Unmatched route (/account/preferences) keeps workspace linked and adds Preferences as current leaf
    const unmatchedRoute = resolveAdaptiveActiveRoute(financeTree, "/account/preferences");
    const unmatchedCrumbs = resolveAdaptiveBreadcrumbs({
      workspaceLabel: "Finance",
      workspaceHref: "/finance/overview",
      activeRoute: unmatchedRoute,
      pathname: "/account/preferences",
    });
    expect(unmatchedCrumbs).toEqual([
      { id: "workspace-root", label: "Finance", href: "/finance/overview", isCurrent: false },
      { id: "path-leaf", label: "Preferences", href: null, isCurrent: true },
    ]);

    // Workspace home itself (when no deeper menu node matches) stays single current crumb
    const homeRoute = resolveAdaptiveActiveRoute([], "/crm");
    const homeCrumbs = resolveAdaptiveBreadcrumbs({
      workspaceLabel: "CRM",
      workspaceHref: "/crm",
      activeRoute: homeRoute,
      pathname: "/crm",
    });
    expect(homeCrumbs).toEqual([
      { id: "workspace-root", label: "CRM", href: "/crm", isCurrent: true },
    ]);
  });

  it("resolves entity-singular detail breadcrumbs, workspace start routes, and primary user key parity", () => {
    const tree = buildAdaptiveNavTree(SAMPLE_USER_TREE, { language: "ar" });
    const guidRoute = resolveAdaptiveActiveRoute(
      tree,
      "/user/users/550e8400-e29b-41d4-a716-446655440000",
    );
    const mockT = (k: string, params?: Record<string, string | number>) => {
      if (k === "navigation.entitySingulars.users") return "المستخدم";
      if (k === "navigation.entityDetailsTitle" && params) {
        return `تفاصيل ${params.entity}`;
      }
      return k;
    };

    const crumbs = resolveAdaptiveBreadcrumbs({
      workspaceLabel: "الإدارة",
      workspaceHref: "/overview",
      activeRoute: guidRoute,
      pathname: "/user/users/550e8400-e29b-41d4-a716-446655440000",
      fallbackDetailsLabel: "التفاصيل",
      resolveDetailsLabel: (parentSeg) => formatBreadcrumbEntityDetailsLabel(parentSeg, mockT),
    });
    expect(crumbs[crumbs.length - 1]?.label).toBe("تفاصيل المستخدم");

    expect(
      resolveAdaptiveWorkspaceHomeHref({
        activeWorkspace: {
          workspaceKey: "crm",
          effectiveHomeRoute: "/crm/forbidden",
          homeRoute: "/crm/leads",
          platformHomeRoute: "/crm/platform",
        },
        navNodes: tree,
        canAccessRoute: (href) => href !== "/crm/forbidden",
      }),
    ).toBe("/crm/leads");

    expect(
      resolveAdaptiveWorkspaceHomeHref({
        activeWorkspace: {
          workspaceKey: "crm",
          effectiveHomeRoute: null,
          homeRoute: "/crm/forbidden",
          platformHomeRoute: "/crm/platform-home",
        },
        navNodes: tree,
        isPlatformContext: true,
        canAccessRoute: (href) => href !== "/crm/forbidden",
      }),
    ).toBe("/crm/platform-home");

    expect(
      resolveAdaptivePrimaryUserKey([
        { workspaceKey: "crm", isOperationalUserWorkspace: false, isLocked: false, workspaceSortOrder: 1 },
        {
          workspaceKey: "user-locked",
          isOperationalUserWorkspace: true,
          isLocked: true,
          workspaceSortOrder: 1,
        },
        {
          workspaceKey: "user-main",
          isOperationalUserWorkspace: true,
          isLocked: false,
          workspaceSortOrder: 2,
        },
      ]),
    ).toBe("user-main");
  });

  it("preserves live tenant-settings at /customization/branding while pruning retired customization routes", () => {
    expect(
      isObsoleteNavigationItem({
        slug: "tenant-settings",
        href: "/customization/branding",
      }),
    ).toBe(false);
    expect(
      isObsoleteNavigationItem({
        slug: "tenant-settings",
        href: "/customization/branding?tab=brand",
      }),
    ).toBe(false);
    expect(
      isObsoleteNavigationItem({
        slug: "customization",
        href: "/customization/branding",
      }),
    ).toBe(true);
    expect(
      isObsoleteNavigationItem({
        slug: "customizer-studio",
        href: "/customizer",
      }),
    ).toBe(true);
    expect(
      isObsoleteNavigationItem({
        slug: "theme-editor",
        href: "/customizer/studio",
      }),
    ).toBe(true);
    expect(
      isObsoleteNavigationItem({
        slug: "themes",
        href: "/customization/themes",
      }),
    ).toBe(true);

    const tree = buildAdaptiveNavTree(
      [
        {
          id: "live-tenant-settings",
          slug: "tenant-settings",
          nameEn: "Tenant Settings",
          nameAr: "إعدادات المستأجر",
          href: "/customization/branding",
          order: 1,
          children: [],
        },
        {
          id: "legacy-customization",
          slug: "customization",
          nameEn: "Customization",
          nameAr: "التخصيص",
          href: "/customization/branding",
          order: 2,
          children: [],
        },
        {
          id: "retired-customizer",
          slug: "customizer-studio",
          nameEn: "Customizer Studio",
          nameAr: "استوديو التخصيص",
          href: "/customizer",
          order: 3,
          children: [],
        },
      ],
      { language: "en" },
    );

    expect(tree.map((node) => node.id)).toEqual(["live-tenant-settings"]);
  });
});
