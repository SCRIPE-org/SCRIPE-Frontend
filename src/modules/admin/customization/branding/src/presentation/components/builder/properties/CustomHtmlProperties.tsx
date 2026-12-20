import { sanitizeBrandingCss, sanitizeRichHtml } from "@core/common/sanitize";
import { CodeEditorField } from "@core/ui/code-editor-field";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function CustomHtmlProperties({ props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <CodeEditorField
        label={t("studio.builder.props.htmlContent")}
        description={t("studio.builder.props.htmlWarning")}
        height={120}
        showPreview
        renderPreview={() => <CustomHtmlPreview content={props.content} css={props.css} />}
        tabs={[
          {
            id: "html",
            label: "HTML",
            language: "html",
            value: (props.content as string) || "",
            onChange: (val) => onUpdateProps({ content: val }),
          },
          {
            id: "css",
            label: "CSS",
            language: "css",
            value: (props.css as string) || "",
            onChange: (val) => onUpdateProps({ css: val }),
          },
        ]}
      />
    </div>
  );
}

export function CustomHtmlPreview({ content, css }: { content: unknown; css: unknown }) {
  const { t } = useI18n();
  const html = typeof content === "string" ? sanitizeRichHtml(content) : "";
  return (
    <div className="scripe-custom-html text-sm">
      {typeof css === "string" && css && <style>{sanitizeBrandingCss(css)}</style>}
      {html ? (
        <div dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <div>
          <p className="text-nx-ink-3">{t("studio.builder.props.noContentPreview")}</p>
        </div>
      )}
    </div>
  );
}
