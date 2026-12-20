import type { GridComponentDef } from "./grid";

export function brandedFull(): GridComponentDef[] {
  return [
    // Full-bleed card, centered with prominent logo + glass card feel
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
      gridColumn: "4 / 10",
      gridRow: "2 / 3",
      alignment: "center",
      verticalAlignment: "center",
      props: { text: "Sign In", fontSize: 24, fontWeight: 600, color: "inherit" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "loginForm",
      gridColumn: "4 / 10",
      gridRow: "3 / 6",
      alignment: "center",
      verticalAlignment: "start",
      props: { showSocial: true, showRemember: true, showForgot: true },
      zIndex: 2,
      visible: true,
    },
    {
      type: "divider",
      gridColumn: "4 / 10",
      gridRow: "6 / 7",
      alignment: "center",
      verticalAlignment: "center",
      props: {},
      zIndex: 1,
      visible: true,
    },
    {
      type: "copyright",
      gridColumn: "4 / 10",
      gridRow: "7 / 8",
      alignment: "center",
      verticalAlignment: "start",
      props: { year: "auto", poweredBy: false },
      zIndex: 1,
      visible: true,
    },
  ];
}

export function immersive(): GridComponentDef[] {
  return [
    // Left: massive cinematic headline, no card (cols 1-7)
    {
      type: "heading",
      gridColumn: "1 / 8",
      gridRow: "3 / 5",
      alignment: "start",
      verticalAlignment: "center",
      props: { text: "The Future\nIs Here.", fontSize: 64, fontWeight: 900, color: "inherit" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "1 / 8",
      gridRow: "5 / 6",
      alignment: "start",
      verticalAlignment: "start",
      props: {
        text: "Enterprise platform for tomorrow's challenges",
        fontSize: 18,
        color: "inherit",
      },
      zIndex: 2,
      visible: true,
    },
    {
      type: "testimonial",
      gridColumn: "2 / 7",
      gridRow: "6 / 7",
      alignment: "start",
      verticalAlignment: "start",
      props: {
        quote: "Revolutionary platform that changed how we work.",
        author: "Sarah Chen",
        role: "CTO",
      },
      zIndex: 1,
      visible: true,
    },
    // Right: form directly on surface (cols 8-12)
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

export function fullscreenForm(): GridComponentDef[] {
  return [
    // Zero-distraction: just logo + form, nothing else
    {
      type: "logo",
      gridColumn: "5 / 9",
      gridRow: "2 / 3",
      alignment: "center",
      verticalAlignment: "end",
      props: { maxWidth: 100 },
      zIndex: 1,
      visible: true,
    },
    {
      type: "heading",
      gridColumn: "4 / 10",
      gridRow: "3 / 4",
      alignment: "center",
      verticalAlignment: "end",
      props: { text: "Sign In", fontSize: 22, fontWeight: 600, color: "inherit" },
      zIndex: 1,
      visible: true,
    },
    {
      type: "loginForm",
      gridColumn: "4 / 10",
      gridRow: "4 / 7",
      alignment: "center",
      verticalAlignment: "start",
      props: { showSocial: false, showRemember: true, showForgot: true },
      zIndex: 1,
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

export function spotlight(): GridComponentDef[] {
  return [
    // Centered card with radial glow behind it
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
      props: { text: "Spotlight", fontSize: 24, fontWeight: 600, color: "inherit" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "4 / 10",
      gridRow: "4 / 5",
      alignment: "center",
      verticalAlignment: "start",
      props: { text: "Authenticate with confidence", fontSize: 14, color: "inherit" },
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
