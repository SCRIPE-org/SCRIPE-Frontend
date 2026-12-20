import { useState } from "react";
import { CollapsibleSection, type CollapsibleSectionProps } from "@core/ui/collapsible-section";
export function DashboardSection({
  defaultOpen = false,
  ...props
}: Omit<CollapsibleSectionProps, "isOpen" | "onToggle"> & { defaultOpen?: boolean }) {
  const [isOpen, setOpen] = useState(defaultOpen);
  return (
    <CollapsibleSection {...props} isOpen={isOpen} onToggle={() => setOpen((open) => !open)} />
  );
}
