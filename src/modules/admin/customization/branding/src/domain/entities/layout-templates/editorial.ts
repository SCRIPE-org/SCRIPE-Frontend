import type { GridComponentDef } from "./grid";

export function magazine(): GridComponentDef[] {
  return [
    // Left: large cinematic hero with headline (cols 1-7)
    {
      type: "heading",
      gridColumn: "1 / 8",
      gridRow: "5 / 7",
      alignment: "start",
      verticalAlignment: "end",
      props: { text: "Transform Your Business", fontSize: 48, fontWeight: 800, color: "#ffffff" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "1 / 8",
      gridRow: "7 / 8",
      alignment: "start",
      verticalAlignment: "start",
      props: {
        text: "Enterprise-grade platform for the modern era",
        fontSize: 16,
        color: "#ffffffbb",
      },
      zIndex: 2,
      visible: true,
    },
    // Right: compact form (cols 8-12)
    {
      type: "logo",
      gridColumn: "9 / 12",
      gridRow: "2 / 3",
      alignment: "start",
      verticalAlignment: "end",
      props: { maxWidth: 120 },
      zIndex: 1,
      visible: true,
    },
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

export function mosaic(): GridComponentDef[] {
  return [
    // Card centered over mosaic pattern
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
      props: { text: "Welcome Back", fontSize: 24, fontWeight: 600, color: "inherit" },
      zIndex: 2,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "4 / 10",
      gridRow: "4 / 5",
      alignment: "center",
      verticalAlignment: "start",
      props: { text: "Sign in to access your dashboard", fontSize: 14, color: "inherit" },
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

export function carousel(): GridComponentDef[] {
  return [
    // Left: testimonial carousel area (cols 1-7)
    {
      type: "logo",
      gridColumn: "2 / 5",
      gridRow: "2 / 3",
      alignment: "start",
      verticalAlignment: "center",
      props: { maxWidth: 100 },
      zIndex: 1,
      visible: true,
    },
    {
      type: "heading",
      gridColumn: "2 / 7",
      gridRow: "3 / 4",
      alignment: "start",
      verticalAlignment: "center",
      props: { text: "Trusted Worldwide", fontSize: 32, fontWeight: 700, color: "inherit" },
      zIndex: 1,
      visible: true,
    },
    {
      type: "subtitle",
      gridColumn: "2 / 7",
      gridRow: "4 / 5",
      alignment: "start",
      verticalAlignment: "start",
      props: { text: "Join thousands of companies", fontSize: 16, color: "inherit" },
      zIndex: 1,
      visible: true,
    },
    {
      type: "testimonial",
      gridColumn: "2 / 7",
      gridRow: "5 / 7",
      alignment: "start",
      verticalAlignment: "start",
      props: {
        quote: "Best enterprise platform we've ever used. Period.",
        author: "Michael Rivera",
        role: "VP Engineering",
      },
      zIndex: 1,
      visible: true,
    },
    // Right: form (cols 8-12)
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
