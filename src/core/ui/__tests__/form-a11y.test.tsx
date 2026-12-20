import { render, screen, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../form";

interface TestFormValues {
  email: string;
}

function TestForm({
  withDescription = false,
  triggerError = false,
}: {
  withDescription?: boolean;
  triggerError?: boolean;
}) {
  const form = useForm<TestFormValues>({ defaultValues: { email: "" } });

  useEffect(() => {
    if (triggerError) {
      form.setError("email", { type: "manual", message: "Email is required" });
    }
  }, [form, triggerError]);

  return (
    <Form {...form}>
      <form>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <input type="email" {...field} />
              </FormControl>
              {withDescription ? <FormDescription>Work email address</FormDescription> : null}
              <FormMessage />
            </FormItem>
          )}
        />
      </form>
    </Form>
  );
}

describe("Form accessibility associations", () => {
  it("omits aria-describedby when valid and no FormDescription is rendered", () => {
    render(<TestForm />);
    const input = screen.getByLabelText("Email");
    expect(input.getAttribute("aria-describedby")).toBeNull();
    expect(input.getAttribute("aria-invalid")).toBe("false");
  });

  it("references only FormMessage and exposes role=alert when invalid without FormDescription", async () => {
    render(<TestForm triggerError />);
    const input = screen.getByLabelText("Email");
    const alert = await screen.findByRole("alert");

    expect(alert.textContent).toBe("Email is required");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(alert.id);
  });

  it("references both FormDescription and FormMessage when both are mounted", async () => {
    render(<TestForm withDescription triggerError />);
    const input = screen.getByLabelText("Email");
    const desc = screen.getByText("Work email address");
    const alert = await screen.findByRole("alert");

    await waitFor(() => {
      expect(input.getAttribute("aria-describedby")).toBe(`${desc.id} ${alert.id}`);
    });
  });

  it("references only FormDescription when valid and FormDescription is mounted", () => {
    render(<TestForm withDescription />);
    const input = screen.getByLabelText("Email");
    const desc = screen.getByText("Work email address");
    expect(input.getAttribute("aria-describedby")).toBe(desc.id);
  });
});
