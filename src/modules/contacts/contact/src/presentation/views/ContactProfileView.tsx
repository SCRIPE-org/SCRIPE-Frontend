import React from "react";
import { useRouter } from "@core/routing/navigation";
import { type ContactProfileTab } from "../viewmodels/useContactProfileViewModel";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { Button } from "@core/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@core/ui/tabs";
import { Skeleton } from "@core/ui/skeleton";
import { EmptyState } from "@core/ui/empty-state";
import {
  ArrowLeft,
  User,
  Phone,
  Briefcase,
  Users,
  ShieldCheck,
  AlertTriangle,
  Building,
} from "lucide-react";

import { useContactProfileWorkspace } from "../viewmodels/useContactProfileViewModel";
import { useContactProfileAccess } from "../viewmodels/useContactProfileAccess";
import { ProfileIdentity } from "./ProfileIdentity";
import { ProfileOverview } from "./ProfileOverview";
import { ProfileContacts } from "./ProfileContacts";
import { ProfileRepresentatives } from "./ProfileRepresentatives";
import { ProfileRelationships } from "./ProfileRelationships";
import { ProfileRoles } from "./ProfileRoles";
import { ProfileHistory } from "./ProfileHistory";
import { ProfileDialogs } from "./ProfileDialogs";
interface ContactProfileViewProps {
  contactId: string;
}

/**
 * Comprehensive 360-degree contact profile workspace view.
 */
export const ContactProfileView = React.memo(function ContactProfileView({
  contactId,
}: ContactProfileViewProps) {
  useModuleLocales(() => import("../../../locales"), "contacts.contact");

  const access = useContactProfileAccess(contactId);
  return <ContactWorkspace key={access.key} contactId={contactId} access={access} />;
});
function ContactWorkspace({
  contactId,
  access,
}: ContactProfileViewProps & { access: ReturnType<typeof useContactProfileAccess> }) {
  const { t } = useI18n();
  const router = useRouter();
  const vm = useContactProfileWorkspace(contactId, access);
  const profile = vm.profile;

  // Unify customer-facing breadcrumbs to Contacts and use authorized display name for terminal segment
  useBreadcrumbOverride(profile?.displayName || t("contact.profile.title"));

  const representativesList = React.useMemo(() => {
    if (!profile?.isOrganization) return [];
    return profile.relationships.filter(
      (rel) =>
        /representative|authorizedsignatory|director|manager|liaison|signatory/i.test(
          rel.relationshipType,
        ) || rel.relationshipType.toLowerCase().includes("rep"),
    );
  }, [profile]);

  if (vm.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48 rounded-lg" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (vm.isError || !profile) {
    return (
      <div className="py-8">
        <EmptyState
          icon={AlertTriangle}
          title={t("contact.profile.loadTitle")}
          description={vm.error?.message || t("contact.profile.loadFailed")}
          action={
            <Button
              variant="outline"
              onClick={() => router.push("/contacts/directory")}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              {t("contact.profile.backToDirectory")}
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* ── Back Navigation ────────────────────────────────────────── */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/contacts/directory")}
          className="gap-1.5 text-xs text-nx-ink-2 hover:text-nx-ink"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t("contact.profile.backToDirectory")}</span>
        </Button>
      </div>
      <ProfileIdentity vm={vm} profile={profile} representativesList={representativesList} />{" "}
      {/* ── Duplicate Alert Banner (if engine flagged match) ────────── */}
      {vm.permissions.canViewHistory && profile.mergeCandidates.length > 0 && (
        <div className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-nx-ink">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-nx-warning-strong" />
            <div className="space-y-1">
              <h4 className="text-sm font-semibold">{t("contact.profile.duplicateAlert")}</h4>
              <p className="text-xs text-nx-warning-strong">
                {t("contact.profile.duplicateAlertDesc")}{" "}
                {profile.mergeCandidates.map((m) => m.reason).join(", ")}
              </p>
            </div>
          </div>
        </div>
      )}
      {/* ── Profile Workspace Tabs ─────────────────────────────────── */}
      <Tabs
        value={vm.activeTab}
        onValueChange={(val) => vm.setActiveTab(val as ContactProfileTab)}
        className="space-y-6"
      >
        <TabsList className="border-nx-line rounded-xl border bg-nx-surface p-1">
          <TabsTrigger value="overview" className="gap-2">
            <User className="h-4 w-4" />
            <span>{t("contact.profile.tabOverview")}</span>
          </TabsTrigger>
          <TabsTrigger value="contacts" className="gap-2">
            <Phone className="h-4 w-4" />
            <span>{t("contact.profile.tabContacts")}</span>
            <span className="bg-nx-raised rounded-full px-1.5 py-0.5 text-xs text-nx-ink-3">
              {profile.contactPoints.length}
            </span>
          </TabsTrigger>
          {profile.isOrganization && (
            <TabsTrigger value="representatives" className="gap-2">
              <Building className="h-4 w-4" />
              <span>{t("contact.profile.tabRepresentatives")}</span>
              <span className="bg-nx-raised rounded-full px-1.5 py-0.5 text-xs text-nx-ink-3">
                {representativesList.length}
              </span>
            </TabsTrigger>
          )}
          <TabsTrigger value="relationships" className="gap-2">
            <Users className="h-4 w-4" />
            <span>{t("contact.profile.tabRelationships")}</span>
            <span className="bg-nx-raised rounded-full px-1.5 py-0.5 text-xs text-nx-ink-3">
              {profile.relationships.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="roles" className="gap-2">
            <Briefcase className="h-4 w-4" />
            <span>{t("contact.profile.tabRoles")}</span>
            <span className="bg-nx-raised rounded-full px-1.5 py-0.5 text-xs text-nx-ink-3">
              {profile.roles.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <ShieldCheck className="h-4 w-4" />
            <span>{t("contact.profile.tabAudit")}</span>
            {vm.permissions.canViewHistory && profile.mergeCandidates.length > 0 && (
              <span className="rounded-full bg-warning/20 px-1.5 py-0.5 text-xs font-bold text-nx-warning-strong">
                {profile.mergeCandidates.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>
        <ProfileOverview vm={vm} profile={profile} representativesList={representativesList} />
        <ProfileContacts vm={vm} profile={profile} />
        {profile.isOrganization && (
          <ProfileRepresentatives
            vm={vm}
            profile={profile}
            representativesList={representativesList}
          />
        )}
        <ProfileRelationships vm={vm} profile={profile} />
        <ProfileRoles vm={vm} profile={profile} />
        <ProfileHistory vm={vm} profile={profile} />{" "}
      </Tabs>
      <ProfileDialogs vm={vm} profile={profile} />{" "}
    </div>
  );
}
