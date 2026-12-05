import type { BookingReportDto } from "../entities/VenueReports";

export interface IVenueReportsService {
  getBookings(params?: {
    page?: number;
    pageSize?: number;
    resourceId?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  }): Promise<{ items: BookingReportDto[] }>;
}
