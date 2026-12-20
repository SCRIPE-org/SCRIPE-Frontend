import type { ContentBlock } from "@core/domain/entities/LoginBrandingTypes";
export interface BlockEditorProps {
  block: ContentBlock;
  onChange: (block: ContentBlock) => void;
}
export function createBlockUpdater<B extends ContentBlock>(
  block: B,
  onChange: BlockEditorProps["onChange"],
) {
  return (patch: Partial<Pick<B["props"], keyof B["props"]>>) => {
    const next = { ...block };
    next.props = { ...block.props, ...patch };
    onChange(next);
  };
}
