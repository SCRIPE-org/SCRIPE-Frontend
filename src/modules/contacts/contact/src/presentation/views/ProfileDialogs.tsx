import { useRouter } from "@core/routing/navigation";
import { EditContactProfileDialog } from "../components/dialogs/EditContactProfileDialog";
import { DeleteContactDialog } from "../components/dialogs/DeleteContactDialog";
import { AddContactDialog } from "../components/dialogs/AddContactDialog";
import { EditContactDialog } from "../components/dialogs/EditContactDialog";
import { AddRoleDialog } from "../components/dialogs/AddRoleDialog";
import { AddRelationshipDialog } from "../components/dialogs/AddRelationshipDialog";
import type { ContactProfilePanel } from "./ContactProfilePanel";
export function ProfileDialogs({ profile, vm }: ContactProfilePanel) {
  const router = useRouter();
  const contactId = profile.id;
  return (
    <>
      {" "}
      <EditContactProfileDialog
        contact={profile.contact}
        profile={profile}
        initialFullName={profile.fullName}
        open={vm.isEditNameOpen}
        onOpenChange={vm.setIsEditNameOpen}
        onSubmit={async (_id, displayName, options) => {
          await vm.handleUpdateName({
            displayName,
            fullName: options?.fullName,
            givenName: options?.givenName,
            middleNames: options?.middleNames,
            familyName: options?.familyName,
            dateOfBirth: options?.dateOfBirth,
            isMinor: options?.isMinor,
            legalName: options?.legalName,
            taxId: options?.taxId,
          });
        }}
      />
      <DeleteContactDialog
        contact={profile.contact}
        open={vm.isDeleteConfirmOpen}
        onOpenChange={vm.setIsDeleteConfirmOpen}
        onConfirm={vm.handleDeleteContact}
        onSuccess={() => router.push("/contacts/directory")}
      />
      <AddContactDialog
        open={vm.isAddContactOpen}
        onOpenChange={vm.setIsAddContactOpen}
        onSubmit={vm.handleAddContact}
      />
      <EditContactDialog
        contact={vm.editingContact}
        open={vm.isEditContactOpen}
        onOpenChange={vm.setIsEditContactOpen}
        onSubmit={vm.handleUpdateContact}
      />
      <AddRoleDialog
        open={vm.isAddRoleOpen}
        onOpenChange={vm.setIsAddRoleOpen}
        onSubmit={vm.handleAddRole}
      />
      <AddRelationshipDialog
        open={vm.isAddRelationshipOpen}
        onOpenChange={vm.setIsAddRelationshipOpen}
        onSubmit={vm.handleAddRelationship}
        currentContactId={contactId}
        sourceContactType={profile.type}
      />
    </>
  );
}
