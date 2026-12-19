// Load registrations before rendering workspace consumers. Authentication only needs its DI container.
import "@modules/auth"; // Eagerly run component registrations
import "@modules/identity"; // Eagerly run identity registrations
import "@modules/customization"; // Eagerly run customization registrations
import "@modules/entitlements"; // Eagerly run entitlements registrations
import "@/modules/custom-fields/custom-fields/bootstrap"; // Registers the CustomFields GenericCrudView extension
export { workspaceLocales } from "@core/providers/workspace-i18n-provider";
