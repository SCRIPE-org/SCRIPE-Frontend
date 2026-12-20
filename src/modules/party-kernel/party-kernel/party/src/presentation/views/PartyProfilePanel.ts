import { usePartyProfileViewModel } from "../viewmodels/usePartyProfileViewModel";

type Model = ReturnType<typeof usePartyProfileViewModel>;
export interface PartyProfilePanel {
  vm: Model;
  profile: NonNullable<Model["profile"]>;
}
export type RepresentativeProps = PartyProfilePanel & {
  representativesList: PartyProfilePanel["profile"]["relationships"];
};
