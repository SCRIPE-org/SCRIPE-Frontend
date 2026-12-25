import { useRouter } from "@core/routing/navigation";
import { EditPartyDialog } from "../components/dialogs/EditPartyDialog";
import { DeletePartyDialog } from "../components/dialogs/DeletePartyDialog";
import { AddContactDialog } from "../components/dialogs/AddContactDialog";
import { EditContactDialog } from "../components/dialogs/EditContactDialog";
import { AddRoleDialog } from "../components/dialogs/AddRoleDialog";
import { AddRelationshipDialog } from "../components/dialogs/AddRelationshipDialog";
import type { PartyProfilePanel } from "./PartyProfilePanel";
export function ProfileDialogs({ profile, vm }: PartyProfilePanel) {
  const router = useRouter();
  const partyId = profile.id;
  return (
    <>
      {" "}
      <EditPartyDialog
        party={profile.party}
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
      <DeletePartyDialog
        party={profile.party}
        open={vm.isDeleteConfirmOpen}
        onOpenChange={vm.setIsDeleteConfirmOpen}
        onConfirm={vm.handleDeleteParty}
        onSuccess={() => router.push("/party-kernel/parties")}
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
        currentPartyId={partyId}
        sourcePartyType={profile.type}
      />
    </>
  );
}
