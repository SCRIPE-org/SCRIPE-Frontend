import type { useSettings } from "@core/providers/settings-provider";
const density = {
  compact: {
    formSpacing: "space-y-3",
    gridGap: "gap-3",
    inputHeight: "h-9",
    buttonSize: "sm",
    separatorSpacing: "pt-4 mt-4",
  },
  comfortable: {
    formSpacing: "space-y-6",
    gridGap: "gap-6",
    inputHeight: "h-12",
    buttonSize: "lg",
    separatorSpacing: "pt-8 mt-8",
  },
  spacious: {
    formSpacing: "space-y-8",
    gridGap: "gap-8",
    inputHeight: "h-14",
    buttonSize: "lg",
    separatorSpacing: "pt-10 mt-10",
  },
  default: {
    formSpacing: "space-y-4",
    gridGap: "gap-4",
    inputHeight: "h-10",
    buttonSize: "default",
    separatorSpacing: "pt-6 mt-6",
  },
} as const;
const fieldStyles: Record<string, string> = {
  compact: "space-y-1",
  spacious: "space-y-4",
  inline: "flex items-center gap-4",
  modern: "space-y-3",
  glass: "space-y-3",
  minimal: "space-y-2",
  card: "space-y-3",
};
export function resolveFormLayout({
  spacingSize,
  formStyle,
}: Pick<ReturnType<typeof useSettings>, "spacingSize" | "formStyle">) {
  const size =
    spacingSize === "compact" || spacingSize === "comfortable" || spacingSize === "spacious"
      ? spacingSize
      : "default";
  const card = formStyle === "card" || formStyle === "modern" || formStyle === "glass";
  return {
    ...density[size],
    fieldSpacing:
      fieldStyles[formStyle || spacingSize] ?? (size === "comfortable" ? "space-y-3" : "space-y-2"),
    container: card
      ? "rounded-nx-lg border border-nx-line bg-nx-surface p-6"
      : formStyle === "minimal"
        ? "p-4"
        : "p-6",
  };
}
