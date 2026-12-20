import type { BlockType, ContentBlock } from "@core/common/types/login-branding.types";
// Seed values for a freshly added block. Text content is localized so a new block
// starts in the admin's own language; icon fields hold a language-neutral emoji
// (sourced from the locale dictionary, not this file, to keep an editable default).
export function createDefaultBlock(type: BlockType, t: (key: string) => string): ContentBlock {
  switch (type) {
    case "text":
      return { type: "text", props: { content: t("studio.block.seed.textContent") } };
    case "image":
      return { type: "image", props: { src: "", alt: t("studio.block.seed.imageAlt") } };
    case "featureList":
      return {
        type: "featureList",
        props: {
          items: [
            {
              icon: t("studio.block.opt.iconPlaceholderSecurity"),
              title: t("studio.block.seed.featureTitle"),
              description: t("studio.block.seed.featureDescription"),
            },
          ],
        },
      };
    case "testimonial":
      return {
        type: "testimonial",
        props: {
          quote: t("studio.block.seed.testimonialQuote"),
          author: t("studio.block.seed.testimonialAuthor"),
          role: t("studio.block.seed.testimonialRole"),
        },
      };
    case "ctaButton":
      return {
        type: "ctaButton",
        props: { label: t("studio.block.seed.ctaLabel"), url: "https://", variant: "default" },
      };
    case "divider":
      return { type: "divider", props: { style: "line" } };
    case "heading":
      return { type: "heading", props: { text: t("studio.block.seed.headingText"), level: "h3" } };
    case "badge":
      return {
        type: "badge",
        props: { label: t("studio.block.seed.badgeLabel"), variant: "info" },
      };
    case "spacer":
      return { type: "spacer", props: { height: 24 } };
    case "alert":
      return {
        type: "alert",
        props: { message: t("studio.block.seed.alertMessage"), variant: "info" },
      };
    case "statsRow":
      return {
        type: "statsRow",
        props: {
          items: [
            {
              value: "10K+",
              label: t("studio.block.seed.statLabel"),
              icon: t("studio.block.opt.iconPlaceholderPeople"),
            },
          ],
        },
      };
    case "socialLinks":
      return {
        type: "socialLinks",
        props: { items: [{ platform: "Twitter", url: "https://twitter.com" }] },
      };
    case "logoCloud":
      return {
        type: "logoCloud",
        props: { items: [{ src: "", alt: t("studio.block.seed.logoAlt") }] },
      };
    case "rating":
      return { type: "rating", props: { value: 4.5, style: "stars" } };
    case "iconRow":
      return {
        type: "iconRow",
        props: {
          items: [
            {
              icon: t("studio.block.opt.iconPlaceholderLink"),
              label: t("studio.block.seed.linkLabel"),
            },
          ],
        },
      };
    case "video":
      return { type: "video", props: { url: "" } };
    case "countdown":
      return {
        type: "countdown",
        props: { targetDate: new Date(Date.now() + 7 * 86400000).toISOString(), style: "simple" },
      };
    case "accordion":
      return {
        type: "accordion",
        props: {
          items: [
            {
              title: t("studio.block.seed.accordionTitle"),
              content: t("studio.block.seed.accordionContent"),
            },
          ],
        },
      };
    case "progressSteps":
      return {
        type: "progressSteps",
        props: {
          items: [
            { label: t("studio.block.seed.stepSignUp") },
            { label: t("studio.block.seed.stepVerify") },
            { label: t("studio.block.seed.stepDone") },
          ],
          activeStep: 0,
        },
      };
    case "avatarStack":
      return { type: "avatarStack", props: { avatarUrls: [], totalCount: "500+" } };
    case "gradientText":
      return {
        type: "gradientText",
        props: {
          text: t("studio.block.seed.gradientTextContent"),
          fromColor: "#6366f1",
          toColor: "#ec4899",
        },
      };
  }
}
