import type { SpacingSize } from "@core/settings";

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
};

export function resolveFormLayout({ spacingSize }: { spacingSize: SpacingSize }) {
  const size =
    spacingSize === "compact" || spacingSize === "comfortable" || spacingSize === "spacious"
      ? spacingSize
      : "default";
  return {
    ...density[size],
    fieldSpacing: fieldStyles[spacingSize] ?? (size === "comfortable" ? "space-y-3" : "space-y-2"),
    container: "p-6",
  };
}
