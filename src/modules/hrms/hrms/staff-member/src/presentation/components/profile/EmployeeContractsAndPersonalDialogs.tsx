"use client";
import type { EmployeeProfileVm } from "./profile-types";
import { CreateEmployeeContractDialog } from "./CreateEmployeeContractDialog";
import { RenewEmployeeContractDialog } from "./RenewEmployeeContractDialog";
import { TerminateEmployeeContractDialog } from "./TerminateEmployeeContractDialog";
import { EmployeePersonalRecordDialog } from "./EmployeePersonalRecordDialog";
import { UploadEmployeeDocumentDialog } from "./UploadEmployeeDocumentDialog";
interface Props {
  vm: EmployeeProfileVm;
}

export function EmployeeContractsAndPersonalDialogs({ vm }: Props) {
  return (
    <>
      <CreateEmployeeContractDialog vm={vm} />
      <RenewEmployeeContractDialog vm={vm} />
      <TerminateEmployeeContractDialog vm={vm} />
      <EmployeePersonalRecordDialog vm={vm} />
      <UploadEmployeeDocumentDialog vm={vm} />
    </>
  );
}
