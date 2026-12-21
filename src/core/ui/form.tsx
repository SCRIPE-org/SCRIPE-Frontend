"use client";

import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { Slot } from "@radix-ui/react-slot";
import {
  Controller,
  ControllerProps,
  FieldPath,
  FieldValues,
  FormProvider,
  useFormContext,
} from "react-hook-form";

import { cn } from "@core/common/utils";
import { Label } from "@core/ui/label";

const Form = FormProvider;

type FormFieldContextValue<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> = {
  name: TName;
};

const FormFieldContext = React.createContext<FormFieldContextValue>({} as FormFieldContextValue);

const FormField = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  ...props
}: ControllerProps<TFieldValues, TName>) => {
  return (
    <FormFieldContext.Provider value={{ name: props.name }}>
      <Controller {...props} />
    </FormFieldContext.Provider>
  );
};

const useFormField = () => {
  const fieldContext = React.useContext(FormFieldContext);
  const itemContext = React.useContext(FormItemContext);
  const formContext = useFormContext();

  if (!fieldContext) {
    throw new Error("useFormField should be used within <FormField>");
  }

  const fieldState =
    fieldContext.name && formContext
      ? formContext.getFieldState(fieldContext.name, formContext.formState)
      : { invalid: false, isDirty: false, isTouched: false, isValidating: false, error: undefined };

  const { id, hasDescription, registerDescription } = itemContext;

  return {
    id,
    name: fieldContext.name,
    formItemId: `${id}-form-item`,
    formLabelId: `${id}-form-item-label`,
    formDescriptionId: `${id}-form-item-description`,
    formMessageId: `${id}-form-item-message`,
    hasDescription,
    registerDescription,
    ...fieldState,
  };
};

/**
 * Returns {@link useFormField} metadata when rendered inside `<FormItem>`,
 * or `null` when used outside react-hook-form `<Form>` context.
 */
const useOptionalFormField = () => {
  const fieldContext = React.useContext(FormFieldContext);
  const itemContext = React.useContext(FormItemContext);
  if (!fieldContext || !itemContext?.id) {
    return null;
  }
  return {
    id: itemContext.id,
    formItemId: `${itemContext.id}-form-item`,
    formLabelId: `${itemContext.id}-form-item-label`,
    formDescriptionId: `${itemContext.id}-form-item-description`,
    formMessageId: `${itemContext.id}-form-item-message`,
  };
};

type FormItemContextValue = {
  id: string;
  hasDescription: boolean;
  registerDescription: () => () => void;
};

const FormItemContext = React.createContext<FormItemContextValue>({} as FormItemContextValue);

// THE field anatomy: label → control → hint/error, on one rhythm. 6px binds
// the label to its control; the hint/error keeps the same step so the block
// reads as a single unit with air around it, not three stacked strangers.
const FormItem = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    const id = React.useId();
    const [descriptionCount, setDescriptionCount] = React.useState(0);
    const registerDescription = React.useCallback(() => {
      setDescriptionCount((count) => count + 1);
      return () => {
        setDescriptionCount((count) => Math.max(0, count - 1));
      };
    }, []);
    const contextValue = React.useMemo<FormItemContextValue>(
      () => ({
        id,
        hasDescription: descriptionCount > 0,
        registerDescription,
      }),
      [id, descriptionCount, registerDescription],
    );

    return (
      <FormItemContext.Provider value={contextValue}>
        <div ref={ref} className={cn("space-y-1.5", className)} {...props} />
      </FormItemContext.Provider>
    );
  },
);
FormItem.displayName = "FormItem";

const FormLabel = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(({ className, ...props }, ref) => {
  const { error, formItemId, formLabelId } = useFormField();

  // An invalid field's label goes danger-ink too, so the error is legible from
  // the label down even when the message is scrolled out of view.
  return (
    <Label
      ref={ref}
      id={formLabelId}
      className={cn(error && "text-nx-danger", className)}
      htmlFor={formItemId}
      {...props}
    />
  );
});
FormLabel.displayName = "FormLabel";

const FormControl = React.forwardRef<
  React.ElementRef<typeof Slot>,
  React.ComponentPropsWithoutRef<typeof Slot>
>(({ "aria-describedby": ariaDescribedBy, ...props }, ref) => {
  const { error, formItemId, formDescriptionId, formMessageId, hasDescription } = useFormField();
  const describedBy =
    [ariaDescribedBy, hasDescription ? formDescriptionId : null, error ? formMessageId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <Slot
      ref={ref}
      id={formItemId}
      aria-describedby={describedBy}
      aria-invalid={!!error}
      {...props}
    />
  );
});
FormControl.displayName = "FormControl";

const FormDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => {
  const { formDescriptionId, registerDescription } = useFormField();

  React.useLayoutEffect(() => {
    if (!registerDescription) return;
    return registerDescription();
  }, [registerDescription]);

  // The hint is the quietest line in the block: one type step below the
  // control, on the tertiary ink.
  return (
    <p
      ref={ref}
      id={formDescriptionId}
      className={cn("text-xs leading-relaxed text-nx-ink-3", className)}
      {...props}
    />
  );
});
FormDescription.displayName = "FormDescription";

const FormMessage = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, children, role, ...props }, ref) => {
  const { error, formMessageId } = useFormField();
  const body = error ? String(error?.message) : children;

  if (!body) {
    return null;
  }

  // Reads instantly without shouting: the danger token at hint size, medium
  // weight — no filled banner, no icon shout, no box around a six-word string.
  // The field itself already carries the danger edge via aria-invalid.
  return (
    <p
      ref={ref}
      id={formMessageId}
      role={error ? "alert" : role}
      className={cn("text-xs font-medium leading-relaxed text-nx-danger", className)}
      {...props}
    >
      {body}
    </p>
  );
});
FormMessage.displayName = "FormMessage";

export {
  useFormField,
  useOptionalFormField,
  Form,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
  FormField,
};
