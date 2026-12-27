import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import { TabsContent } from "@core/ui/tabs";
import { EmptyState } from "@core/ui/empty-state";
import { Phone, Mail, MapPin, Globe, Plus, Trash2, Pencil } from "lucide-react";
import type { ContactProfilePanel } from "./ContactProfilePanel";
export function ProfileContacts({ profile, vm }: ContactProfilePanel) {
  const { t } = useI18n();
  const getContactIcon = (type?: string) => {
    const t = type?.toLowerCase() || "";
    if (t.includes("phone") || t.includes("mobile")) return <Phone className="h-4 w-4" />;
    if (t.includes("email")) return <Mail className="h-4 w-4" />;
    if (t.includes("address")) return <MapPin className="h-4 w-4" />;
    if (t.includes("web")) return <Globe className="h-4 w-4" />;
    return <Phone className="h-4 w-4" />;
  };
  return (
    <TabsContent value="contacts" className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-nx-ink">{t("contact.profile.tabContacts")}</h3>
        {vm.permissions.canManageContacts && (
          <Button
            size="sm"
            onClick={() => vm.setIsAddContactOpen(true)}
            className="gap-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t("contact.profile.addContact")}</span>
          </Button>
        )}
      </div>

      {profile.contactPoints.length === 0 ? (
        <EmptyState
          icon={Phone}
          title={t("contact.profile.noContacts")}
          description="Register telephone, email, WhatsApp, or address details for this contact."
          action={
            vm.permissions.canManageContacts ? (
              <Button variant="outline" onClick={() => vm.setIsAddContactOpen(true)}>
                {t("contact.profile.addContact")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {profile.contactPoints.map((contact) => (
            <Card
              key={contact.id}
              className="border-nx-line flex items-center justify-between bg-nx-surface p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="bg-nx-accent-wash flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-nx-accent">
                  {getContactIcon(contact.type)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-nx-ink-3">{contact.type}</span>
                    {contact.isPrimary && (
                      <Badge variant="outline" className="py-0 text-[10px]">
                        {t("contact.profile.primaryContact")}
                      </Badge>
                    )}
                  </div>
                  <div className="truncate text-sm font-medium text-nx-ink">{contact.value}</div>
                </div>
              </div>

              {(vm.permissions.canEditContactPoint || vm.permissions.canRemoveContact) && (
                <div className="flex items-center gap-1">
                  {vm.permissions.canEditContactPoint && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-nx-ink-3 hover:text-nx-ink"
                      aria-label={`${t("contact.editTitle")}: ${contact.value}`}
                      onClick={() => {
                        vm.setEditingContact(contact);
                        vm.setIsEditContactOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                  {vm.permissions.canRemoveContact && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-nx-ink-3 hover:text-destructive"
                      aria-label={`${t("contact.deleteTitle")}: ${contact.value}`}
                      onClick={() =>
                        vm.handleRemoveContact(contact.id).catch(() => {
                          /* Error already shown by the profile model. */
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}{" "}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </TabsContent>
  );
}
