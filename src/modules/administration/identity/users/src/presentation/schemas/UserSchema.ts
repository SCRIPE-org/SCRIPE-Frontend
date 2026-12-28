/**
 * User Form Schema
 *
 * Zod validation schema for user forms.
 */
import { z } from "zod";
import { isValidPhoneNumber } from "@core/ui/phone-input";

export type TranslateUserFn = (key: string, params?: Record<string, string | number>) => string;

/**
 * Builds the create-user Zod schema (strictly email-invitation-only).
 * Creators never assign local passwords; the invited user sets their own credentials
 * via the single-use setup link sent to their email address.
 */
export function buildCreateUserSchema(t: TranslateUserFn) {
  return z.object({
    username: z
      .string()
      .min(3, t("user.validation.usernameMin"))
      .max(100, t("user.validation.usernameMax"))
      .regex(/^[a-zA-Z0-9_]+$/, t("user.validation.usernameFormat")),
    firstName: z.string().max(100, t("user.validation.firstNameMax")).optional(),
    lastName: z.string().max(100, t("user.validation.lastNameMax")).optional(),
    phoneNumber: z
      .string()
      .max(20, t("user.validation.phoneMax"))
      .refine((val) => !val || !val.trim() || isValidPhoneNumber(val), {
        message: t("user.validation.invalidPhone"),
      })
      .optional()
      .or(z.literal("")),
    email: z
      .string()
      .min(1, t("user.validation.emailRequiredForInvite"))
      .email(t("user.validation.invalidEmail"))
      .max(200, t("user.validation.emailMax")),
    notes: z.string().max(500, t("user.validation.notesMax")).optional(),
  });
}

/**
 * Builds the update-user Zod schema with localized validation messages.
 */
export function buildUpdateUserSchema(t: TranslateUserFn) {
  return z.object({
    firstName: z.string().max(100, t("user.validation.firstNameMax")).optional(),
    lastName: z.string().max(100, t("user.validation.lastNameMax")).optional(),
    phoneNumber: z
      .string()
      .max(20, t("user.validation.phoneMax"))
      .refine((val) => !val || !val.trim() || isValidPhoneNumber(val), {
        message: t("user.validation.invalidPhone"),
      })
      .optional()
      .or(z.literal("")),
    email: z
      .string()
      .email(t("user.validation.invalidEmail"))
      .max(200, t("user.validation.emailMax"))
      .optional()
      .or(z.literal("")),
    notes: z.string().max(500, t("user.validation.notesMax")).optional(),
    isActive: z.boolean().optional(),
  });
}

/**
 * Builds the reset-password-link Zod schema (optional audit reason up to 500 chars).
 */
export function buildResetPasswordSchema(t: TranslateUserFn) {
  return z.object({
    reason: z.string().max(500, t("user.validation.reasonMax")).optional(),
  });
}

/**
 * Builds the reset-MFA Zod schema (optional audit reason + revokePasskeys toggle).
 */
export function buildResetMfaSchema(t: TranslateUserFn) {
  return z.object({
    reason: z.string().max(500, t("user.validation.reasonMax")).optional(),
    revokePasskeys: z.boolean().default(false),
  });
}

/**
 * Builds the assign-role Zod schema with localized messages.
 */
export function buildAssignRoleSchema(t: TranslateUserFn) {
  return z.object({
    roleId: z.string().min(1, t("user.validation.roleRequired")),
    tenantId: z.string().optional(),
    inheritToChildren: z.boolean().optional(),
    expiresAt: z.string().optional(),
  });
}

export type CreateUserFormData = z.infer<ReturnType<typeof buildCreateUserSchema>>;
export type UpdateUserFormData = z.infer<ReturnType<typeof buildUpdateUserSchema>>;
export type ResetPasswordFormData = z.infer<ReturnType<typeof buildResetPasswordSchema>>;
export type ResetMfaFormData = z.infer<ReturnType<typeof buildResetMfaSchema>>;
export type AssignRoleFormData = z.infer<ReturnType<typeof buildAssignRoleSchema>>;
