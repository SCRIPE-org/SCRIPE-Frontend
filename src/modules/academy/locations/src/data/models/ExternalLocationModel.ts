/** Wire DTO returned by the Academy External Locations API. */
export interface ExternalLocationModel {
  id: string;
  branchId?: string | null;
  nameEn: string;
  nameAr: string;
  address?: string | null;
  contactName?: string | null;
  contactPhone?: string | null;
  notes?: string | null;
  availabilityDisclaimer: string;
  isActive: boolean;
}

/** Wire request DTO for creating an Academy external training location. */
export interface CreateLocationRequestModel {
  branchId?: string | null;
  nameEn: string;
  nameAr: string;
  address?: string | null;
  contactName?: string | null;
  contactPhone?: string | null;
  notes?: string | null;
}
