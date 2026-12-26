import { useContactProfileViewModel } from "../viewmodels/useContactProfileViewModel";

type Model = ReturnType<typeof useContactProfileViewModel>;
export interface ContactProfilePanel {
  vm: Model;
  profile: NonNullable<Model["profile"]>;
}
export type RepresentativeProps = ContactProfilePanel & {
  representativesList: ContactProfilePanel["profile"]["relationships"];
};
