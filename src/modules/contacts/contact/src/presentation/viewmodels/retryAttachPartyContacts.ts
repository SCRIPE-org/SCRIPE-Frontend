import { getPartyKernelContainer } from "../../../../di";

export interface RetryAttachPartyContactsInput {
  partyId: string;
  failedPhone?: string;
  failedEmail?: string;
  idempotencyKey?: string;
}

/**
 * Shared contact-point attachment recovery helper used by both person and organization
 * create-dialog ViewModels so lookup, write order, and `:phone` / `:email` idempotency
 * keys remain identical across retries.
 */
export async function retryAttachPartyContacts(
  input: RetryAttachPartyContactsInput,
): Promise<void> {
  const { partyRepository, contactPointRepository } = getPartyKernelContainer();

  let existingContacts: { value: string; type: string }[] = [];
  try {
    if (contactPointRepository) {
      const res = await contactPointRepository.getAll({ page: 1, pageSize: 50 });
      existingContacts = res.items.filter((c) => c.contactId === input.partyId);
    }
  } catch {
    // Fall back to idempotent write replay
  }

  if (input.failedPhone && !existingContacts.some((c) => c.value === input.failedPhone)) {
    await partyRepository.addContactPoint({
      partyId: input.partyId,
      type: "Phone",
      value: input.failedPhone,
      isPrimary: true,
      idempotencyKey: input.idempotencyKey ? `${input.idempotencyKey}:phone` : undefined,
    });
  }

  if (input.failedEmail && !existingContacts.some((c) => c.value === input.failedEmail)) {
    await partyRepository.addContactPoint({
      partyId: input.partyId,
      type: "Email",
      value: input.failedEmail,
      isPrimary: true,
      idempotencyKey: input.idempotencyKey ? `${input.idempotencyKey}:email` : undefined,
    });
  }
}
