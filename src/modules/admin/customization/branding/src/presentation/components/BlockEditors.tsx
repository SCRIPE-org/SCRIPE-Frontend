import type { ContentBlock } from "@core/domain/entities/LoginBrandingTypes";
import type { BlockEditorProps } from "./block-editors/block-update";
import { BasePropsEditor } from "./block-editors/BasePropsEditor";
import { TextEditor, HeadingEditor, GradientTextEditor } from "./block-editors/TypographyEditors";
import { ImageEditor, VideoEditor } from "./block-editors/MediaEditors";
import { FeatureListEditor, AccordionEditor } from "./block-editors/ListEditors";
import {
  TestimonialEditor,
  RatingEditor,
  AvatarStackEditor,
} from "./block-editors/EndorsementEditors";
import { CtaEditor, SocialLinksEditor } from "./block-editors/ActionEditors";
import { DividerEditor, SpacerEditor, BadgeEditor } from "./block-editors/LayoutEditors";
import { AlertEditor, CountdownEditor, ProgressStepsEditor } from "./block-editors/StatusEditors";
import { StatsRowEditor, IconRowEditor } from "./block-editors/MetricEditors";
import { LogoCloudEditor } from "./block-editors/LogoCloudEditor";
export {
  BasePropsEditor,
  TextEditor,
  HeadingEditor,
  GradientTextEditor,
  ImageEditor,
  VideoEditor,
  FeatureListEditor,
  AccordionEditor,
  TestimonialEditor,
  RatingEditor,
  AvatarStackEditor,
  CtaEditor,
  SocialLinksEditor,
  DividerEditor,
  SpacerEditor,
  BadgeEditor,
  AlertEditor,
  CountdownEditor,
  ProgressStepsEditor,
  StatsRowEditor,
  IconRowEditor,
  LogoCloudEditor,
};
const editors = {
  text: TextEditor,
  image: ImageEditor,
  featureList: FeatureListEditor,
  testimonial: TestimonialEditor,
  ctaButton: CtaEditor,
  divider: DividerEditor,
  heading: HeadingEditor,
  badge: BadgeEditor,
  spacer: SpacerEditor,
  alert: AlertEditor,
  statsRow: StatsRowEditor,
  socialLinks: SocialLinksEditor,
  logoCloud: LogoCloudEditor,
  rating: RatingEditor,
  iconRow: IconRowEditor,
  video: VideoEditor,
  countdown: CountdownEditor,
  accordion: AccordionEditor,
  progressSteps: ProgressStepsEditor,
  avatarStack: AvatarStackEditor,
  gradientText: GradientTextEditor,
} satisfies Record<ContentBlock["type"], React.ComponentType<BlockEditorProps>>;
export function InlineEditor(props: BlockEditorProps) {
  const type = props.block.type;
  const Editor = Object.hasOwn(editors, type) ? editors[type] : null;
  return (
    <>
      {Editor && <Editor {...props} />}
      <BasePropsEditor {...props} />
    </>
  );
}
