import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { PermissionProvider } from "@core/providers/permission-provider";
import { I18nProvider } from "@core/providers/i18n-provider";
import { en } from "@core/locales/en";
import { ar } from "@core/locales/ar";
import { CrudWriteForm } from "./crud-write-form";

afterEach(cleanup);
describe.each([
  { language: "en", labels: en.common, name: "Name", value: "Pitch A" },
  { language: "ar", labels: ar.common, name: "الاسم", value: "ملعب أ" },
] as const)("CRUD form discovery ($language)", ({ language, labels, name, value }) => {
  it("supports cancellation and retry without discarding edits after a failed refresh", async () => {
    const refetch = vi.fn(async () => undefined);
    const onSubmit = vi.fn(async () => undefined);
    const onCancel = vi.fn();
    const fields = [{ name: "name", label: name, type: "text" as const }];
    const initialValues = vi.fn(() => ({}));
    function form(hasSettled: boolean, error: Error | null) {
      return (
        <PermissionProvider>
          <I18nProvider initialLanguage={language} isolatedPreview>
            <CrudWriteForm
              enabled
              open
              fields={fields}
              initialValues={initialValues}
              discovery={{ hasSettled, error, isReady: hasSettled && !error, refetch }}
              onSubmit={onSubmit}
              onCancel={onCancel}
            />
          </I18nProvider>
        </PermissionProvider>
      );
    }
    const { rerender } = render(form(false, null));
    fireEvent.click(screen.getByText(labels.cancel));
    expect(onCancel).toHaveBeenCalledOnce();
    const failure = new Error("503");
    rerender(form(false, failure));
    expect(initialValues).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText(labels.retry));
    expect(refetch).toHaveBeenCalledOnce();
    rerender(form(true, null));
    const input = screen.getByLabelText(name);
    fireEvent.change(input, { target: { value } });
    rerender(form(true, failure));
    expect(screen.getByLabelText(name)).toBe(input);
    expect(input).toHaveValue(value);
    const save = screen.getByRole("button", { name: labels.save });
    expect(save).toBeDisabled();
    fireEvent.click(save);
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText(labels.retry));
    expect(refetch).toHaveBeenCalledTimes(2);
    rerender(form(true, null));
    expect(input).toHaveValue(value);
    fireEvent.click(screen.getByRole("button", { name: labels.save }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: value })),
    );
  });
});
