import type { GridComponentDef } from "./grid";

export function splitRight(): GridComponentDef[] {
  return [
    // Left: branding panel (cols 1-6)
    {
      type: "heading",
      gridColumn: "1 / 7",
      gridRow: "3 / 4",
      alignment: "center",
      verticalAlignment: "center",
      props: { text: "Welcome", fontSize: 36, fontWeight: 700, color: "#ffffff" },
      zIndex: 1,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "1 / 7",
      gridRow: "4 / 5",
      alignment: "center",
      verticalAlignment: "start",
      props: { text: "Manage. Secure. Scale.", fontSize: 18, color: "#ffffffcc" },
      zIndex: 1,
      visible: true,
    },
    {
      type: "featureList",
      gridColumn: "2 / 6",
      gridRow: "5 / 7",
      alignment: "start",
      verticalAlignment: "start",
      props: { items: ["Enterprise Security", "Multi-Tenant", "Real-Time Analytics"] },
      zIndex: 1,
      visible: true,
    },
    // Right: form panel (cols 7-12)
    {
      type: "logo",
      gridColumn: "8 / 12",
      gridRow: "2 / 3",
      alignment: "center",
      verticalAlignment: "end",
      props: { maxWidth: 160 },
      zIndex: 1,
      visible: true,
    },
    {
      type: "loginForm",
      gridColumn: "8 / 12",
      gridRow: "3 / 7",
      alignment: "center",
      verticalAlignment: "center",
      props: { showSocial: true, showRemember: true, showForgot: true },
      zIndex: 1,
      visible: true,
    },
    {
      type: "copyright",
      gridColumn: "8 / 12",
      gridRow: "8 / 9",
      alignment: "center",
      verticalAlignment: "end",
      props: { year: "auto", poweredBy: false },
      zIndex: 1,
      visible: true,
    },
  ];
}

export function splitLeft(): GridComponentDef[] {
  return [
    // Left: form panel (cols 1-6)
    {
      type: "logo",
      gridColumn: "2 / 6",
      gridRow: "2 / 3",
      alignment: "center",
      verticalAlignment: "end",
      props: { maxWidth: 160 },
      zIndex: 1,
      visible: true,
    },
    {
      type: "loginForm",
      gridColumn: "2 / 6",
      gridRow: "3 / 7",
      alignment: "center",
      verticalAlignment: "center",
      props: { showSocial: true, showRemember: true, showForgot: true },
      zIndex: 1,
      visible: true,
    },
    {
      type: "copyright",
      gridColumn: "2 / 6",
      gridRow: "8 / 9",
      alignment: "center",
      verticalAlignment: "end",
      props: { year: "auto", poweredBy: false },
      zIndex: 1,
      visible: true,
    },
    // Right: branding (cols 7-12)
    {
      type: "heading",
      gridColumn: "7 / 13",
      gridRow: "3 / 4",
      alignment: "center",
      verticalAlignment: "center",
      props: { text: "Welcome", fontSize: 36, fontWeight: 700, color: "#ffffff" },
      zIndex: 1,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "7 / 13",
      gridRow: "4 / 5",
      alignment: "center",
      verticalAlignment: "start",
      props: { text: "Manage. Secure. Scale.", fontSize: 18, color: "#ffffffcc" },
      zIndex: 1,
      visible: true,
    },
    {
      type: "featureList",
      gridColumn: "8 / 12",
      gridRow: "5 / 7",
      alignment: "start",
      verticalAlignment: "start",
      props: { items: ["Enterprise Security", "Multi-Tenant", "Real-Time Analytics"] },
      zIndex: 1,
      visible: true,
    },
  ];
}

export function splitDiagonal(): GridComponentDef[] {
  return [
    // Left diagonal branding area (cols 1-6)
    {
      type: "logo",
      gridColumn: "1 / 5",
      gridRow: "1 / 2",
      alignment: "start",
      verticalAlignment: "center",
      props: { maxWidth: 80 },
      zIndex: 2,
      visible: true,
    },
    {
      type: "heading",
      gridColumn: "1 / 6",
      gridRow: "3 / 5",
      alignment: "start",
      verticalAlignment: "center",
      props: { text: "Secure By Design", fontSize: 38, fontWeight: 700, color: "#ffffff" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "1 / 6",
      gridRow: "5 / 6",
      alignment: "start",
      verticalAlignment: "start",
      props: {
        text: "Built from the ground up with zero-trust architecture",
        fontSize: 14,
        color: "#ffffffaa",
      },
      zIndex: 2,
      visible: true,
    },
    // Right form panel (cols 7-12)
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

export function verticalSplit(): GridComponentDef[] {
  return [
    // Top half: brand banner (rows 1-3)
    {
      type: "logo",
      gridColumn: "5 / 9",
      gridRow: "1 / 2",
      alignment: "center",
      verticalAlignment: "end",
      props: { maxWidth: 140 },
      zIndex: 2,
      visible: true,
    },
    {
      type: "heading",
      gridColumn: "3 / 11",
      gridRow: "2 / 3",
      alignment: "center",
      verticalAlignment: "center",
      props: { text: "Your Workspace", fontSize: 36, fontWeight: 700, color: "#ffffff" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "3 / 11",
      gridRow: "3 / 4",
      alignment: "center",
      verticalAlignment: "start",
      props: { text: "Sign in to continue where you left off", fontSize: 14, color: "#ffffffbb" },
      zIndex: 2,
      visible: true,
    },
    // Bottom half: form (rows 4-8)
    {
      type: "divider",
      gridColumn: "1 / 13",
      gridRow: "4 / 5",
      alignment: "center",
      verticalAlignment: "start",
      props: {},
      zIndex: 1,
      visible: true,
    },
    {
      type: "loginForm",
      gridColumn: "4 / 10",
      gridRow: "4 / 7",
      alignment: "center",
      verticalAlignment: "center",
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
      props: { year: "auto" },
      zIndex: 1,
      visible: true,
    },
  ];
}
