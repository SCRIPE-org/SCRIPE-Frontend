import type { GridComponentDef } from "./grid";

export function dualPanel(): GridComponentDef[] {
  return [
    // Header bar (row 1)
    {
      type: "logo",
      gridColumn: "1 / 3",
      gridRow: "1 / 2",
      alignment: "start",
      verticalAlignment: "center",
      props: { maxWidth: 80 },
      zIndex: 2,
      visible: true,
    },
    {
      type: "footer",
      gridColumn: "10 / 13",
      gridRow: "1 / 2",
      alignment: "end",
      verticalAlignment: "center",
      props: {},
      zIndex: 1,
      visible: true,
    },
    // Left features panel (cols 1-6, rows 2-8)
    {
      type: "heading",
      gridColumn: "2 / 6",
      gridRow: "3 / 4",
      alignment: "start",
      verticalAlignment: "center",
      props: { text: "Everything You Need", fontSize: 28, fontWeight: 700, color: "inherit" },
      zIndex: 1,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "2 / 6",
      gridRow: "4 / 5",
      alignment: "start",
      verticalAlignment: "start",
      props: { text: "Comprehensive management platform", fontSize: 14, color: "inherit" },
      zIndex: 1,
      visible: true,
    },
    {
      type: "featureList",
      gridColumn: "2 / 6",
      gridRow: "5 / 7",
      alignment: "start",
      verticalAlignment: "start",
      props: {
        items: ["User Management", "Permission Control", "Analytics Dashboard", "API Access"],
      },
      zIndex: 1,
      visible: true,
    },
    // Right form (cols 7-12, rows 2-8)
    {
      type: "loginForm",
      gridColumn: "7 / 12",
      gridRow: "3 / 7",
      alignment: "center",
      verticalAlignment: "center",
      props: { showSocial: true, showRemember: true, showForgot: true },
      zIndex: 1,
      visible: true,
    },
    {
      type: "copyright",
      gridColumn: "7 / 12",
      gridRow: "8 / 9",
      alignment: "center",
      verticalAlignment: "end",
      props: { year: "auto" },
      zIndex: 1,
      visible: true,
    },
  ];
}

export function asymmetric(): GridComponentDef[] {
  return [
    // Left: wide branding panel with accent divider (cols 1-7)
    {
      type: "logo",
      gridColumn: "2 / 4",
      gridRow: "2 / 3",
      alignment: "start",
      verticalAlignment: "center",
      props: { maxWidth: 100 },
      zIndex: 2,
      visible: true,
    },
    {
      type: "heading",
      gridColumn: "2 / 7",
      gridRow: "3 / 5",
      alignment: "start",
      verticalAlignment: "center",
      props: { text: "Power Your Workflow", fontSize: 42, fontWeight: 800, color: "#ffffff" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "featureList",
      gridColumn: "2 / 7",
      gridRow: "5 / 7",
      alignment: "start",
      verticalAlignment: "start",
      props: {
        items: ["Role-Based Access", "Audit Logging", "Custom Workflows", "API Integration"],
      },
      zIndex: 2,
      visible: true,
    },
    {
      type: "divider",
      gridColumn: "7 / 8",
      gridRow: "1 / 9",
      alignment: "center",
      verticalAlignment: "center",
      props: {},
      zIndex: 3,
      visible: true,
    },
    // Right: narrow form (cols 8-12)
    {
      type: "loginForm",
      gridColumn: "8 / 13",
      gridRow: "3 / 7",
      alignment: "center",
      verticalAlignment: "center",
      props: { showSocial: true, showRemember: true, showForgot: true },
      zIndex: 1,
      visible: true,
    },
    {
      type: "copyright",
      gridColumn: "8 / 13",
      gridRow: "8 / 9",
      alignment: "center",
      verticalAlignment: "end",
      props: { year: "auto" },
      zIndex: 1,
      visible: true,
    },
  ];
}

export function stacked(): GridComponentDef[] {
  return [
    // Top brand banner (rows 1-3)
    {
      type: "logo",
      gridColumn: "5 / 9",
      gridRow: "1 / 2",
      alignment: "center",
      verticalAlignment: "end",
      props: { maxWidth: 120 },
      zIndex: 1,
      visible: true,
    },
    {
      type: "heading",
      gridColumn: "3 / 11",
      gridRow: "2 / 3",
      alignment: "center",
      verticalAlignment: "center",
      props: { text: "Welcome Back", fontSize: 28, fontWeight: 700, color: "#ffffff" },
      zIndex: 1,
      visible: true,
    },
    // Bottom form (rows 4-8)
    {
      type: "loginForm",
      gridColumn: "4 / 10",
      gridRow: "4 / 7",
      alignment: "center",
      verticalAlignment: "start",
      props: { showSocial: true, showRemember: true, showForgot: true },
      zIndex: 1,
      visible: true,
    },
    {
      type: "copyright",
      gridColumn: "4 / 10",
      gridRow: "8 / 9",
      alignment: "center",
      verticalAlignment: "end",
      props: { year: "auto", poweredBy: false },
      zIndex: 1,
      visible: true,
    },
  ];
}
