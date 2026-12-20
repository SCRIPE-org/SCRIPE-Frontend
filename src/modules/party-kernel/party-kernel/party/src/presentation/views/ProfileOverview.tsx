import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { TabsContent } from "@core/ui/tabs";
import { User, Phone, MapPin, Plus, Building, Info } from "lucide-react";
import type { RepresentativeProps } from "./PartyProfilePanel";
import { profileDate } from "./partyProfileDisplay";
export function ProfileOverview({ profile, vm, representativesList }: RepresentativeProps) {
  const { t, language } = useI18n();
  const formatDate = (value?: string) => profileDate(value, language);
  return (
    <TabsContent value="overview" className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Specific Type Details */}
        <Card className="border-nx-line bg-nx-surface">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              {profile.isPerson ? (
                <User className="h-4 w-4 text-nx-accent" />
              ) : (
                <Building className="h-4 w-4 text-success" />
              )}
              <span>
                {profile.isPerson
                  ? t("party.profile.personDetails")
                  : t("party.profile.orgDetails")}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {profile.isPerson ? (
              <>
                <div className="border-nx-line flex justify-between border-b py-2">
                  <span className="text-nx-ink-3">{t("party.profile.fullName")}</span>
                  <span className="font-medium text-nx-ink">{profile.fullName}</span>
                </div>
                {profile.person?.givenName && (
                  <div className="border-nx-line flex justify-between border-b py-2">
                    <span className="text-nx-ink-3">{t("party.profile.givenName")}</span>
                    <span className="font-medium text-nx-ink">{profile.person.givenName}</span>
                  </div>
                )}
                {profile.person?.middleNames && (
                  <div className="border-nx-line flex justify-between border-b py-2">
                    <span className="text-nx-ink-3">{t("party.profile.middleNames")}</span>
                    <span className="font-medium text-nx-ink">{profile.person.middleNames}</span>
                  </div>
                )}
                {profile.person?.familyName && (
                  <div className="border-nx-line flex justify-between border-b py-2">
                    <span className="text-nx-ink-3">{t("party.profile.familyName")}</span>
                    <span className="font-medium text-nx-ink">{profile.person.familyName}</span>
                  </div>
                )}
                <div className="border-nx-line flex justify-between border-b py-2">
                  <span className="text-nx-ink-3">{t("party.profile.isMinor")}</span>
                  <Badge variant={profile.person?.isMinor ? "secondary" : "outline"}>
                    {profile.person?.isMinor
                      ? t("party.profile.minorYes")
                      : t("party.profile.minorNo")}
                  </Badge>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-nx-ink-3">{t("party.profile.dob")}</span>
                  {profile.person?.dateOfBirth ? (
                    <span className="font-medium text-nx-ink">
                      {formatDate(profile.person.dateOfBirth)}
                    </span>
                  ) : profile.person !== null ? (
                    <span className="text-nx-ink-3">—</span>
                  ) : (
                    <span className="text-xs italic text-nx-ink-3">
                      {t("party.profile.dobRestricted")}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="border-nx-line flex justify-between border-b py-2">
                  <span className="text-nx-ink-3">{t("party.profile.legalName")}</span>
                  <span className="font-medium text-nx-ink">{profile.legalName || "—"}</span>
                </div>
                <div className="border-nx-line flex justify-between border-b py-2">
                  <span className="text-nx-ink-3">{t("party.profile.commercialName")}</span>
                  <span className="font-medium text-nx-ink">{profile.displayName}</span>
                </div>
                <div className="border-nx-line flex justify-between border-b py-2">
                  <span className="text-nx-ink-3">{t("party.profile.taxId")}</span>
                  <span className="font-mono text-xs text-nx-ink">{profile.taxId || "—"}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-nx-ink-3">
                    {t("party.profile.authorizedRepresentatives")}
                  </span>
                  <span className="flex items-center gap-1 text-xs font-semibold">
                    {representativesList.length > 0 ? (
                      <Badge
                        variant="outline"
                        className="h-4 border-success/30 px-1.5 py-0 text-[10px] text-success"
                      >
                        {t("party.profile.registeredCount", { count: representativesList.length })}
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="h-4 border-nx-line px-1.5 py-0 text-[10px] text-nx-ink-3"
                      >
                        {t("party.profile.noneAssigned")}
                      </Badge>
                    )}
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Primary Contact Overview */}
        <Card className="border-nx-line bg-nx-surface">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Phone className="h-4 w-4 text-nx-accent" />
              <span>{t("party.directory.quickContact")}</span>
            </CardTitle>
            {vm.permissions.canManageContacts && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => vm.setIsAddContactOpen(true)}
                className="h-8 gap-1 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t("party.profile.addContact")}</span>
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="border-nx-line flex justify-between border-b py-2">
              <span className="text-nx-ink-3">{t("party.profile.primaryTelephone")}</span>
              <span className="font-medium text-nx-ink">
                {profile.primaryPhone || t("party.directory.noContactRegistered")}
              </span>
            </div>
            <div className="border-nx-line flex justify-between border-b py-2">
              <span className="text-nx-ink-3">{t("party.profile.primaryEmail")}</span>
              <span className="font-medium text-nx-ink">
                {profile.primaryEmail || t("party.directory.noContactRegistered")}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-nx-ink-3">{t("party.profile.totalMethods")}</span>
              <span className="font-semibold text-nx-ink">{profile.contactPoints.length}</span>
            </div>
          </CardContent>
        </Card>

        {/* Addresses Section for Person */}
        {profile.isPerson && (
          <Card className="border-nx-line bg-nx-surface md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin className="h-4 w-4 text-nx-accent" />
                <span>{t("party.profile.addressesTitle")}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="bg-nx-raised border-nx-line flex items-start gap-3 rounded-lg border p-3.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-nx-accent" />
                <p className="text-xs leading-relaxed text-nx-ink-2">
                  {t("party.profile.addressesPendingDesc")}
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </TabsContent>
  );
}
