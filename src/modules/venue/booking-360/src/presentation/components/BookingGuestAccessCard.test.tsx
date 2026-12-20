import React from "react";
import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { BookingGuestAccessCard } from "./BookingGuestAccessCard";

const { booking360RepoMock } = vi.hoisted(() => ({
  booking360RepoMock: {
    getById: vi.fn(),
    getGuestAccessStatus: vi.fn(),
    generateGuestAccess: vi.fn(),
    sendGuestLink: vi.fn(),
    revokeGuestAccess: vi.fn(),
  },
}));

vi.mock("@modules/venue/di", () => ({
  getVenueContainer: vi.fn(() => ({
    booking360Repository: booking360RepoMock,
  })),
}));

describe("BookingGuestAccessCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // @ts-expect-error mock canvas getContext in jsdom
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      fillRect: vi.fn(),
      clearRect: vi.fn(),
      getImageData: vi.fn(() => ({ data: new Array(4) })),
      putImageData: vi.fn(),
      createImageData: vi.fn(() => []),
      setTransform: vi.fn(),
      drawImage: vi.fn(),
      save: vi.fn(),
      fillText: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      stroke: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      rotate: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
    }));
  });

  it("loads status and displays not generated state if no active link", async () => {
    booking360RepoMock.getGuestAccessStatus.mockResolvedValueOnce({
      hasActiveLink: false,
      isRevoked: false,
    });

    render(
      <BookingGuestAccessCard
        reservationId="res-123"
        t={(k, opts) => String(opts?.defaultValue ?? k)}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Not Generated")).toBeInTheDocument();
      expect(screen.getByText("Generate Guest Link")).toBeInTheDocument();
    });
  });

  it("generates guest link on button click and renders link with copy button, PIN, and QR pass", async () => {
    booking360RepoMock.getGuestAccessStatus.mockResolvedValueOnce({
      hasActiveLink: false,
      isRevoked: false,
    });

    booking360RepoMock.generateGuestAccess.mockResolvedValueOnce({
      guestAccessLink: "/bookings/guest#test-token-777",
      expiresAtUtc: "2026-10-15T00:00:00Z",
    });

    render(
      <BookingGuestAccessCard
        reservationId="res-123"
        t={(k, opts) => String(opts?.defaultValue ?? k)}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Generate Guest Link")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Generate Guest Link"));

    await waitFor(() => {
      expect(booking360RepoMock.generateGuestAccess).toHaveBeenCalledWith("res-123");
      expect(screen.getByDisplayValue(/test-token-777/)).toBeInTheDocument();
      expect(screen.getByTestId("copy-guest-link-button")).toBeInTheDocument();
      expect(screen.getByTestId("guest-access-pin")).toBeInTheDocument();
      expect(screen.getByTestId("copy-pin-button")).toBeInTheDocument();
      expect(screen.getByTestId("guest-access-qrcode")).toBeInTheDocument();
    });
  });

  it("revokes guest link after confirming in ConfirmationDialog without window.confirm", async () => {
    booking360RepoMock.getGuestAccessStatus.mockResolvedValue({
      hasActiveLink: true,
      expiresAtUtc: "2026-10-15T00:00:00Z",
      isRevoked: false,
    });

    booking360RepoMock.revokeGuestAccess.mockResolvedValueOnce(undefined);
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);

    render(<BookingGuestAccessCard reservationId="res-123" t={(k) => k} />);

    await waitFor(() => {
      expect(screen.getByText("Revoke Access")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Revoke Access"));

    const dialog = await screen.findByRole("alertdialog");
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(booking360RepoMock.revokeGuestAccess).not.toHaveBeenCalled();

    const buttons = within(dialog).getAllByRole("button");
    fireEvent.click(buttons[buttons.length - 1]);

    await waitFor(() => {
      expect(booking360RepoMock.revokeGuestAccess).toHaveBeenCalledWith(
        "res-123",
        "Revoked by operator",
      );
    });
  });

  it("resets stale state, closes pending revoke dialog on reservationId switch, and restores focus on cancel", async () => {
    booking360RepoMock.getGuestAccessStatus.mockImplementation((id: string) => {
      if (id === "res-A") {
        return Promise.resolve({
          hasActiveLink: true,
          expiresAtUtc: "2026-10-15T00:00:00Z",
          isRevoked: false,
        });
      }
      return new Promise(() => {});
    });

    const { rerender } = render(
      <BookingGuestAccessCard reservationId="res-A" customerEmail="a@club.test" t={(k) => k} />,
    );

    const revokeTrigger = await screen.findByRole("button", { name: "Revoke Access" });
    expect(screen.getByRole("button", { name: "Dispatch to Email" })).toBeInTheDocument();

    fireEvent.click(revokeTrigger);
    const dialog = await screen.findByRole("alertdialog");

    // Cancel returns focus to the external Revoke Access trigger button
    const cancelBtn = within(dialog).getAllByRole("button")[0];
    fireEvent.click(cancelBtn);
    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      expect(revokeTrigger).toHaveFocus();
    });

    // Re-open dialog for res-A, then switch reservationId to res-B mid-lookup
    fireEvent.click(revokeTrigger);
    await screen.findByRole("alertdialog");

    rerender(
      <BookingGuestAccessCard reservationId="res-B" customerEmail="b@club.test" t={(k) => k} />,
    );

    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Dispatch to Email" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Revoke Access" })).not.toBeInTheDocument();
    });
    expect(booking360RepoMock.revokeGuestAccess).not.toHaveBeenCalled();
    expect(booking360RepoMock.sendGuestLink).not.toHaveBeenCalled();
  });
});
