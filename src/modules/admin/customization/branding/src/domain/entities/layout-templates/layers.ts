import type { GridComponentDef } from "./grid";

export function floating(): GridComponentDef[] {
  return [
    // Card floating over pattern background
    {
      type: "logo",
      gridColumn: "5 / 9",
      gridRow: "2 / 3",
      alignment: "center",
      verticalAlignment: "end",
      props: { maxWidth: 120 },
      zIndex: 2,
      visible: true,
    },
    {
      type: "heading",
      gridColumn: "4 / 10",
      gridRow: "3 / 4",
      alignment: "center",
      verticalAlignment: "end",
      props: { text: "Welcome", fontSize: 24, fontWeight: 600, color: "inherit" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "4 / 10",
      gridRow: "4 / 5",
      alignment: "center",
      verticalAlignment: "start",
      props: { text: "Enter your credentials", fontSize: 13, color: "inherit" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "loginForm",
      gridColumn: "4 / 10",
      gridRow: "4 / 7",
      alignment: "center",
      verticalAlignment: "center",
      props: { showSocial: true, showRemember: true, showForgot: true },
      zIndex: 2,
      visible: true,
    },
    {
      type: "copyright",
      gridColumn: "5 / 9",
      gridRow: "8 / 9",
      alignment: "center",
      verticalAlignment: "end",
      props: { year: "auto" },
      zIndex: 1,
      visible: true,
    },
  ];
}

export function overlay(): GridComponentDef[] {
  return [
    // Glassmorphism card floating over background
    {
      type: "logo",
      gridColumn: "5 / 9",
      gridRow: "2 / 3",
      alignment: "center",
      verticalAlignment: "end",
      props: { maxWidth: 120 },
      zIndex: 2,
      visible: true,
    },
    {
      type: "heading",
      gridColumn: "4 / 10",
      gridRow: "3 / 4",
      alignment: "center",
      verticalAlignment: "center",
      props: { text: "Welcome Back", fontSize: 22, fontWeight: 600, color: "inherit" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "4 / 10",
      gridRow: "4 / 5",
      alignment: "center",
      verticalAlignment: "start",
      props: { text: "Secure access to your workspace", fontSize: 14, color: "inherit" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "loginForm",
      gridColumn: "4 / 10",
      gridRow: "4 / 7",
      alignment: "center",
      verticalAlignment: "center",
      props: { showSocial: true, showRemember: true, showForgot: true },
      zIndex: 2,
      visible: true,
    },
    {
      type: "footer",
      gridColumn: "5 / 9",
      gridRow: "8 / 9",
      alignment: "center",
      verticalAlignment: "end",
      props: {},
      zIndex: 1,
      visible: true,
    },
  ];
}

export function glassMorphism(): GridComponentDef[] {
  return [
    // Floating glass card with glow orbs
    {
      type: "logo",
      gridColumn: "5 / 9",
      gridRow: "2 / 3",
      alignment: "center",
      verticalAlignment: "end",
      props: { maxWidth: 130 },
      zIndex: 3,
      visible: true,
    },
    {
      type: "heading",
      gridColumn: "4 / 10",
      gridRow: "3 / 4",
      alignment: "center",
      verticalAlignment: "center",
      props: { text: "Welcome", fontSize: 26, fontWeight: 700, color: "inherit" },
      zIndex: 3,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "4 / 10",
      gridRow: "4 / 5",
      alignment: "center",
      verticalAlignment: "start",
      props: { text: "Sign in to your account", fontSize: 14, color: "inherit" },
      zIndex: 3,
      visible: true,
    },
    {
      type: "loginForm",
      gridColumn: "4 / 10",
      gridRow: "4 / 7",
      alignment: "center",
      verticalAlignment: "center",
      props: { showSocial: true, showRemember: true, showForgot: true },
      zIndex: 3,
      visible: true,
    },
    {
      type: "footer",
      gridColumn: "5 / 9",
      gridRow: "8 / 9",
      alignment: "center",
      verticalAlignment: "end",
      props: {},
      zIndex: 1,
      visible: true,
    },
  ];
}

export function gradientWave(): GridComponentDef[] {
  return [
    // Top branded wave section (rows 1-3)
    {
      type: "logo",
      gridColumn: "5 / 9",
      gridRow: "1 / 2",
      alignment: "center",
      verticalAlignment: "end",
      props: { maxWidth: 100 },
      zIndex: 2,
      visible: true,
    },
    {
      type: "heading",
      gridColumn: "3 / 11",
      gridRow: "2 / 3",
      alignment: "center",
      verticalAlignment: "center",
      props: { text: "Your Platform", fontSize: 36, fontWeight: 700, color: "#ffffff" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "3 / 11",
      gridRow: "3 / 4",
      alignment: "center",
      verticalAlignment: "start",
      props: { text: "Empowering teams everywhere", fontSize: 16, color: "#ffffffbb" },
      zIndex: 2,
      visible: true,
    },
    // Below wave: form (rows 4-8)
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
      props: { year: "auto" },
      zIndex: 1,
      visible: true,
    },
  ];
}
