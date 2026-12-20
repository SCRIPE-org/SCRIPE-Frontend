import type { CanvasComponentType } from "../../../../domain/entities/CanvasComponent";
import { useI18n } from "@core/providers/i18n-provider";
import { LogoProperties } from "./LogoProperties";
import { LoginFormProperties } from "./LoginFormProperties";
import { ForgotFormProperties } from "./ForgotFormProperties";
import { ResetFormProperties } from "./ResetFormProperties";
import { TypographyProperties } from "./TypographyProperties";
import { CtaButtonProperties } from "./CtaButtonProperties";
import { ImageProperties } from "./ImageProperties";
import { TestimonialProperties } from "./TestimonialProperties";
import { DividerProperties } from "./DividerProperties";
import { CopyrightProperties } from "./CopyrightProperties";
import { SocialLoginProperties } from "./SocialLoginProperties";
import { FeatureListProperties } from "./FeatureListProperties";
import { FooterProperties } from "./FooterProperties";
import { CustomHtmlProperties } from "./CustomHtmlProperties";
import { VideoBgProperties } from "./VideoBgProperties";
import type { ComponentType } from "react";
import type { PropertyEditorProps } from "./PropertyEditorProps";
const editors = {
  logo: LogoProperties,
  loginForm: LoginFormProperties,
  forgotForm: ForgotFormProperties,
  resetForm: ResetFormProperties,
  heading: TypographyProperties,
  subtitle: TypographyProperties,
  ctaButton: CtaButtonProperties,
  image: ImageProperties,
  testimonial: TestimonialProperties,
  divider: DividerProperties,
  copyright: CopyrightProperties,
  socialLogin: SocialLoginProperties,
  featureList: FeatureListProperties,
  footer: FooterProperties,
  customHtml: CustomHtmlProperties,
  videoBg: VideoBgProperties,
} satisfies Record<CanvasComponentType, ComponentType<PropertyEditorProps>>;
export function ComponentProperties(settings: PropertyEditorProps) {
  const { t } = useI18n();
  if (!Object.hasOwn(editors, settings.type)) {
    return (
      <p className="text-[10px] italic text-nx-ink-3">{t("studio.builder.props.noSettings")}</p>
    );
  }
  const Editor = editors[settings.type];
  return <Editor {...settings} />;
}
