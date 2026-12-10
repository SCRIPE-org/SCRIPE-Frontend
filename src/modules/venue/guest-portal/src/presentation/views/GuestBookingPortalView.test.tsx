import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { GuestBookingPortalView } from "./GuestBookingPortalView";

const { guestPortalServiceMock } = vi.hoisted(() => ({
  guestPortalServiceMock: {
    exchangeSession: vi.fn(),
    getBooking: vi.fn(),
    cancelBooking: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock("@modules/venue/di", () => ({
  getVenueContainer: vi.fn(() => ({
    guestPortalService: guestPortalServiceMock,
    guestPortalRepository: guestPortalServiceMock,
  })),
}));

// Mock i18n
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string | number>) => {
      if (params?.reservationNumber) return `Cancel ${params.reservationNumber}?`;
      return key;
    },
    language: "en",
    direction: "ltr",
    setLanguage: vi.fn(),
    registerBothLanguages: vi.fn(),
  }),
}));

describe("GuestBookingPortalView", () => {
  const mockBooking = {
    reservationNumber: "RES-9999",
    venueName: "Metropolis Sports Hub",
    facilityName: "Olympic Arena",
    resourceName: "Court 4",
    startUtc: "2026-10-10T10:00:00Z",
    endUtc: "2026-10-10T11:00:00Z",
    timeZoneId: "UTC",
    status: "Confirmed",
    quantity: 1,
    customerName: "Jane Doe",
    financialSummary: {
      invoiceNumber: "INV-001",
      currencyCode: "USD",
      totalAmount: 100,
      paidAmount: 100,
      outstandingAmount: 0,
      status: "Paid",
    },
    allowedActions: ["Cancel"],
    canCancel: true,
    instructions: "Please enter through gate 4.",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    window.location.hash = "";
  });

  it("extracts token from hash, strips hash via replaceState, and exchanges session", async () => {
    window.location.hash = "#test-opaque-token-12345";
    const replaceStateSpy = vi.spyOn(window.history, "replaceState");

    guestPortalServiceMock.exchangeSession.mockResolvedValueOnce({
      guestSessionToken: "session-token-xyz",
      expiresAtUtc: "2026-10-11T10:00:00Z",
      reservation: mockBooking,
    });

    render(<GuestBookingPortalView />);

    // Hash should be wiped immediately
    expect(replaceStateSpy).toHaveBeenCalledWith(null, "", window.location.pathname);

    // Should call exchangeSession with the token from the hash
    expect(guestPortalServiceMock.exchangeSession).toHaveBeenCalledWith("test-opaque-token-12345");

    // Wait for booking details to render
    await waitFor(() => {
      expect(screen.getByText("RES-9999")).toBeInTheDocument();
      expect(screen.getByText("Olympic Arena")).toBeInTheDocument();
      expect(screen.getByText("Court 4")).toBeInTheDocument();
    });
  });

  it("displays empty state when no token is in hash and no active session exists", async () => {
    window.location.hash = "";
    guestPortalServiceMock.getBooking.mockRejectedValueOnce(new Error("Unauthorized"));

    render(<GuestBookingPortalView />);

    await waitFor(() => {
      expect(screen.getByText("Invalid or Expired Link")).toBeInTheDocument();
    });
  });

  it("allows guest to cancel booking when canCancel is true", async () => {
    window.location.hash = "#token-for-cancel";
    vi.spyOn(window.history, "replaceState").mockImplementation(() => {});

    guestPortalServiceMock.exchangeSession.mockResolvedValueOnce({
      guestSessionToken: "session-token-xyz",
      expiresAtUtc: "2026-10-11T10:00:00Z",
      reservation: mockBooking,
    });

    const cancelSpy = guestPortalServiceMock.cancelBooking.mockResolvedValueOnce({
      reservationNumber: "RES-9999",
      status: "Cancelled",
    });
    guestPortalServiceMock.getBooking.mockResolvedValueOnce({
      ...mockBooking,
      status: "Cancelled",
      canCancel: false,
    });

    render(<GuestBookingPortalView />);

    await waitFor(() => {
      expect(screen.getByText("RES-9999")).toBeInTheDocument();
    });

    const cancelBtn = screen.getByText("Cancel Reservation");
    expect(cancelBtn).toBeInTheDocument();

    fireEvent.click(cancelBtn);

    // Modal opens
    await waitFor(() => {
      expect(screen.getByText("Yes, Cancel Booking")).toBeInTheDocument();
    });

    const confirmBtn = screen.getByText("Yes, Cancel Booking");
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledWith(
        "Cancelled by guest via self-service portal",
        expect.any(String),
      );
      expect(guestPortalServiceMock.getBooking).toHaveBeenCalledOnce();
      expect(
        screen.getByText("Your reservation has been cancelled successfully."),
      ).toBeInTheDocument();
    });
  });

  it.each([
    [
      "Unavailable",
      "Billing Unavailable",
      "Billing details are managed separately because Finance is not enabled for this workspace.",
    ],
    [
      "PendingExternalReference",
      "External Settlement Pending",
      "External settlement is awaiting operator reference confirmation.",
    ],
    [
      "ExternallyConfirmed",
      "Externally Confirmed",
      "Settled outside native billing.",
    ],
  ])(
    "never renders fake Paid badge for %s guest financial status",
    async (status, expectedStatusText, expectedNoticeText) => {
      window.location.hash = `#token-${status}`;
      vi.spyOn(window.history, "replaceState").mockImplementation(() => {});

      guestPortalServiceMock.exchangeSession.mockResolvedValueOnce({
        guestSessionToken: "session-token-ext",
        expiresAtUtc: "2026-10-11T10:00:00Z",
        reservation: {
          ...mockBooking,
          financialSummary: {
            invoiceNumber: status === "Unavailable" ? null : "EXT-REF-2026",
            currencyCode: "SAR",
            totalAmount: 0,
            paidAmount: 0,
            outstandingAmount: 0,
            status,
          },
        },
      });

      render(<GuestBookingPortalView />);

      await waitFor(() => {
        expect(screen.getByTestId("guest-finance-status")).toHaveTextContent(expectedStatusText);
      });
      expect(screen.queryByText("Paid in Full")).not.toBeInTheDocument();
      expect(screen.getByText(expectedNoticeText)).toBeInTheDocument();
    },
  );
});
