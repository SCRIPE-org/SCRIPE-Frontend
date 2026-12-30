import { getContactsContainer } from "../../../../di";

export interface RetryAttachContactPointsInput {
  contactId: string;
  failedPhone?: string;
  failedEmail?: string;
  idempotencyKey?: string;
}

/**
 * Shared contact-point attachment recovery helper used by both person and organization
 * create-dialog ViewModels so lookup, write order, and `:phone` / `:email` idempotency
 * keys remain identical across retries.
 */
export async function retryAttachContactPoints(
  input: RetryAttachContactPointsInput,
): Promise<void> {
  const { contactRepository, contactPointRepository } = getContactsContainer();

  let existingContacts: { value: string; type: string }[] = [];
  try {
    if (contactPointRepository) {
      const res = await contactPointRepository.getAll({ page: 1, pageSize: 50 });
      existingContacts = res.items.filter((c) => c.contactId === input.contactId);
    }
  } catch {
    // Fall back to idempotent write replay
  }

  if (input.failedPhone && !existingContacts.some((c) => c.value === input.failedPhone)) {
    await contactRepository.addContactPoint({
      contactId: input.contactId,
      type: "Phone",
      value: input.failedPhone,
      isPrimary: true,
      idempotencyKey: input.idempotencyKey ? `${input.idempotencyKey}:phone` : undefined,
    });
  }

  if (input.failedEmail && !existingContacts.some((c) => c.value === input.failedEmail)) {
    await contactRepository.addContactPoint({
      contactId: input.contactId,
      type: "Email",
      value: input.failedEmail,
      isPrimary: true,
      idempotencyKey: input.idempotencyKey ? `${input.idempotencyKey}:email` : undefined,
    });
  }
}
