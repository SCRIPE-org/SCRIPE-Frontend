"use client";

import React, { memo } from "react";
import type { Contact } from "../../domain/entities/Contact";
import type { useContactsDirectoryViewModel } from "../viewmodels/useContactsDirectoryViewModel";
import { CreatePersonDialog } from "./dialogs/CreatePersonDialog";
import { CreateOrganizationDialog } from "./dialogs/CreateOrganizationDialog";
import { EditContactProfileDialog } from "./dialogs/EditContactProfileDialog";
import { DeleteContactDialog } from "./dialogs/DeleteContactDialog";
import { ContactQuickPreviewSheet } from "./ContactQuickPreviewSheet";
import { QuickContactLookupDialog } from "./dialogs/QuickContactLookupDialog";

export interface ContactsDirectoryDialogsProps {
  vm: ReturnType<typeof useContactsDirectoryViewModel>;
  isQuickLookupOpen: boolean;
  onQuickLookupOpenChange: (open: boolean) => void;
  onNavigateToProfile: (partyId: string) => void;
}

/**
 * Encapsulated dialog and sheet mounts for ContactsDirectoryView.
 */
export const ContactsDirectoryDialogs = memo(function ContactsDirectoryDialogs({
  vm,
  isQuickLookupOpen,
  onQuickLookupOpenChange,
  onNavigateToProfile,
}: ContactsDirectoryDialogsProps) {
  return (
    <>
      <CreatePersonDialog
        open={vm.isCreatePersonOpen}
        onOpenChange={vm.setIsCreatePersonOpen}
        onSubmit={vm.handleCreatePerson}
        onSuccessNavigate={onNavigateToProfile}
        existingPartyNames={vm.parties.map((p) => p.displayName)}
      />
      <CreateOrganizationDialog
        open={vm.isCreateOrgOpen}
        onOpenChange={vm.setIsCreateOrgOpen}
        onSubmit={vm.handleCreateOrganization}
        onSuccessNavigate={onNavigateToProfile}
      />
      <EditContactProfileDialog
        party={vm.editingParty}
        profile={vm.editingPartyProfile}
        initialFullName={vm.editingPartyFullName}
        open={!!vm.editingParty}
        onOpenChange={(open) => !open && vm.setEditingParty(null)}
        onSubmit={vm.handleUpdateName}
      />
      <DeleteContactDialog
        party={vm.deletingParty}
        open={!!vm.deletingParty}
        onOpenChange={(open) => !open && vm.setDeletingParty(null)}
        onConfirm={vm.handleDelete}
      />
      <ContactQuickPreviewSheet
        party={vm.previewParty}
        profile={vm.previewPartyProfile}
        open={!!vm.previewParty}
        onOpenChange={(open) => !open && vm.setPreviewParty(null)}
        onNavigateToProfile={onNavigateToProfile}
        onEditParty={(party: Contact) => {
          vm.setPreviewParty(null);
          vm.setEditingParty(party);
        }}
      />
      <QuickContactLookupDialog
        open={isQuickLookupOpen}
        onOpenChange={onQuickLookupOpenChange}
        onSelectContact={onNavigateToProfile}
      />
    </>
  );
});
