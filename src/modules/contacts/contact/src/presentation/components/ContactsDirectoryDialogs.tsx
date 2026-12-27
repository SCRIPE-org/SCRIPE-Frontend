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
  onNavigateToProfile: (contactId: string) => void;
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
        existingContactNames={vm.contacts.map((p) => p.displayName)}
      />
      <CreateOrganizationDialog
        open={vm.isCreateOrgOpen}
        onOpenChange={vm.setIsCreateOrgOpen}
        onSubmit={vm.handleCreateOrganization}
        onSuccessNavigate={onNavigateToProfile}
      />
      <EditContactProfileDialog
        contact={vm.editingContact}
        profile={vm.editingContactProfile}
        initialFullName={vm.editingContactFullName}
        open={!!vm.editingContact}
        onOpenChange={(open) => !open && vm.setEditingContact(null)}
        onSubmit={vm.handleUpdateName}
      />
      <DeleteContactDialog
        contact={vm.deletingContact}
        open={!!vm.deletingContact}
        onOpenChange={(open) => !open && vm.setDeletingContact(null)}
        onConfirm={vm.handleDelete}
      />
      <ContactQuickPreviewSheet
        contact={vm.previewContact}
        profile={vm.previewContactProfile}
        open={!!vm.previewContact}
        onOpenChange={(open) => !open && vm.setPreviewContact(null)}
        onNavigateToProfile={onNavigateToProfile}
        onEditContact={(contact: Contact) => {
          vm.setPreviewContact(null);
          vm.setEditingContact(contact);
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
