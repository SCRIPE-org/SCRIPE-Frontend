/**
 * MergeCandidate Entity
 *
 * Domain entity representing a MergeCandidate.
 */

/**
 * MergeCandidate data from API
 */
export interface MergeCandidateData {
  id: string;
  primaryContactId: string;
  duplicateContactId: string;
  status: string;
  reason: string;
  /** Confidence score (0-1) that the two contacts are the same entity. */
  matchScore?: number;
  createdAt: string;
  modifiedAt?: string;
}

/**
 * MergeCandidate entity class
 */
export class MergeCandidate {
  constructor(public readonly data: MergeCandidateData) {}

  get id(): string {
    return this.data.id;
  }

  get primaryContactId(): string {
    return this.data.primaryContactId;
  }

  get duplicateContactId(): string {
    return this.data.duplicateContactId;
  }

  get status(): string {
    return this.data.status;
  }

  get reason(): string {
    return this.data.reason;
  }

  get matchScore(): number | undefined {
    return this.data.matchScore;
  }

  get createdAt(): string {
    return this.data.createdAt;
  }

  get modifiedAt(): string | undefined {
    return this.data.modifiedAt;
  }

  /**
   * Creates an immutable copy of the entity with updated merge candidate data.
   *
   * @param updates - Partial properties to merge into the entity.
   * @returns A new MergeCandidate instance with updated values.
   */
  copyWith(updates: Partial<MergeCandidateData>): MergeCandidate {
    return new MergeCandidate({ ...this.data, ...updates });
  }
}
