import type { GridComponentDef } from "./grid";

export function centered(): GridComponentDef[] {
  return [
    {
      type: "logo",
      gridColumn: "5 / 9",
      gridRow: "2 / 3",
      alignment: "center",
      verticalAlignment: "end",
      props: { maxWidth: 200 },
      zIndex: 1,
      visible: true,
    },
    {
      type: "heading",
      gridColumn: "4 / 10",
      gridRow: "3 / 4",
      alignment: "center",
      verticalAlignment: "end",
      props: { text: "Welcome Back", fontSize: 28, fontWeight: 700, color: "inherit" },
      zIndex: 1,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "4 / 10",
      gridRow: "4 / 5",
      alignment: "center",
      verticalAlignment: "start",
      props: { text: "Sign in to continue", fontSize: 14, color: "inherit" },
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
      props: { year: "auto", poweredBy: false },
      zIndex: 1,
      visible: true,
    },
  ];
}

export function minimal(): GridComponentDef[] {
  return [
    {
      type: "logo",
      gridColumn: "5 / 9",
      gridRow: "2 / 3",
      alignment: "center",
      verticalAlignment: "end",
      props: { maxWidth: 140 },
      zIndex: 1,
      visible: true,
    },
    {
      type: "loginForm",
      gridColumn: "4 / 10",
      gridRow: "3 / 7",
      alignment: "center",
      verticalAlignment: "center",
      props: { showSocial: false, showRemember: true, showForgot: true },
      zIndex: 1,
      visible: true,
    },
  ];
}

export function sidebarCompact(): GridComponentDef[] {
  return [
    // Left: ultra-narrow brand strip (cols 1-2)
    {
      type: "logo",
      gridColumn: "1 / 2",
      gridRow: "1 / 2",
      alignment: "center",
      verticalAlignment: "center",
      props: { maxWidth: 50 },
      zIndex: 1,
      visible: true,
    },
    {
      type: "copyright",
      gridColumn: "1 / 2",
      gridRow: "8 / 9",
      alignment: "center",
      verticalAlignment: "end",
      props: { year: "auto" },
      zIndex: 1,
      visible: true,
    },
    // Right: form takes remaining space (cols 3-12)
    {
      type: "heading",
      gridColumn: "5 / 11",
      gridRow: "2 / 3",
      alignment: "center",
      verticalAlignment: "end",
      props: { text: "Welcome Back", fontSize: 24, fontWeight: 600, color: "inherit" },
      zIndex: 1,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "5 / 11",
      gridRow: "3 / 4",
      alignment: "center",
      verticalAlignment: "start",
      props: { text: "Sign in to your account", fontSize: 14, color: "inherit" },
      zIndex: 1,
      visible: true,
    },
    {
      type: "loginForm",
      gridColumn: "5 / 11",
      gridRow: "3 / 7",
      alignment: "center",
      verticalAlignment: "center",
      props: { showSocial: true, showRemember: true, showForgot: true },
      zIndex: 1,
      visible: true,
    },
  ];
}

export function cornerCard(): GridComponentDef[] {
  return [
    // Large hero branding area (cols 1-8, rows 2-7)
    {
      type: "heading",
      gridColumn: "2 / 8",
      gridRow: "3 / 5",
      alignment: "start",
      verticalAlignment: "center",
      props: { text: "Build\nSomething Great", fontSize: 56, fontWeight: 900, color: "inherit" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "2 / 8",
      gridRow: "5 / 6",
      alignment: "start",
      verticalAlignment: "start",
      props: { text: "Your platform awaits", fontSize: 18, color: "inherit" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "featureList",
      gridColumn: "2 / 7",
      gridRow: "6 / 8",
      alignment: "start",
      verticalAlignment: "start",
      props: { items: ["Enterprise Ready", "Scalable", "Secure"] },
      zIndex: 1,
      visible: true,
    },
    // Corner card (cols 9-12, rows 5-8)
    {
      type: "logo",
      gridColumn: "9 / 12",
      gridRow: "3 / 4",
      alignment: "start",
      verticalAlignment: "center",
      props: { maxWidth: 60 },
      zIndex: 2,
      visible: true,
    },
    {
      type: "loginForm",
      gridColumn: "8 / 13",
      gridRow: "4 / 8",
      alignment: "center",
      verticalAlignment: "center",
      props: { showSocial: false, showRemember: true, showForgot: true },
      zIndex: 2,
      visible: true,
    },
  ];
}
