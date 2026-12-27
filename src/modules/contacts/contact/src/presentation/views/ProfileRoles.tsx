import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { TabsContent } from "@core/ui/tabs";
import { EmptyState } from "@core/ui/empty-state";
import { Briefcase, Plus, Trash2 } from "lucide-react";
import type { ContactProfilePanel } from "./ContactProfilePanel";
import { profileDate } from "./contactProfileDisplay";
import { localizeContactRole } from "../utils/localizeContactRole";
export function ProfileRoles({ profile, vm }: ContactProfilePanel) {
  const { t, language } = useI18n();
  const formatDate = (value?: string) => profileDate(value, language);
  return (
    <TabsContent value="roles" className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-nx-ink">{t("contact.profile.tabRoles")}</h3>
        {vm.permissions.canManageRoles && (
          <Button size="sm" onClick={() => vm.setIsAddRoleOpen(true)} className="gap-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" />
            <span>{t("contact.profile.addRole")}</span>
          </Button>
        )}
      </div>

      {profile.roles.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={t("contact.profile.noRoles")}
          description="Assign operational roles such as Customer, Coach, Player, Vendor, or Sponsor."
          action={
            vm.permissions.canManageRoles ? (
              <Button variant="outline" onClick={() => vm.setIsAddRoleOpen(true)}>
                {t("contact.profile.addRole")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {profile.roles.map((role) => (
            <Card
              key={role.id}
              className="border-nx-line flex items-center justify-between bg-nx-surface p-4"
            >
              <div className="space-y-1">
                <div className="text-sm font-semibold text-nx-ink">
                  {localizeContactRole(role.roleType, t)}
                </div>
                <div className="text-xs text-nx-ink-3">
                  {t("contact.profile.assignedOn")}: {formatDate(role.createdAt)}
                </div>
              </div>

              {vm.permissions.canRemoveRole && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-nx-ink-3 hover:text-destructive"
                  aria-label={`${t("contact.deleteTitle")}: ${localizeContactRole(role.roleType, t)}`}
                  onClick={() =>
                    vm.handleRemoveRole(role.id).catch(() => {
                      /* Error already shown by the profile model. */
                    })
                  }
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </TabsContent>
  );
}
