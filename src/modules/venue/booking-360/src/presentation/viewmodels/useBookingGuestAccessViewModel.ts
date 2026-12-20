"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { getVenueContainer } from "@modules/venue/di";
import type { GuestAccessStatus } from "../../domain/entities/Booking360";

export function deriveAccessPin(seed: string): string {
  if (!seed) return "100000";
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  const pinNum = (Math.abs(hash) % 900000) + 100000;
  return String(pinNum);
}

export interface UseBookingGuestAccessViewModelProps {
  reservationId: string;
  customerEmail?: string | null;
}

interface ReservationScopedState {
  reservationId: string;
  loading: boolean;
  status: GuestAccessStatus | null;
  activeLink: string | null;
  generating: boolean;
  sending: boolean;
  revoking: boolean;
  sendSuccess: string | null;
  feedbackError: string | null;
}

function createInitialScopedState(reservationId: string): ReservationScopedState {
  return {
    reservationId,
    loading: true,
    status: null,
    activeLink: null,
    generating: false,
    sending: false,
    revoking: false,
    sendSuccess: null,
    feedbackError: null,
  };
}

export function useBookingGuestAccessViewModel({
  reservationId,
  customerEmail,
}: UseBookingGuestAccessViewModelProps) {
  const { booking360Repository } = getVenueContainer();
  const activeReservationIdRef = useRef(reservationId);
  const [scopedState, setScopedState] = useState<ReservationScopedState>(() =>
    createInitialScopedState(reservationId),
  );
  const [pendingRevokeReservationId, setPendingRevokeReservationId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);

  useEffect(() => {
    activeReservationIdRef.current = reservationId;
  }, [reservationId]);

  const patchForReservation = useCallback(
    (targetId: string, updater: (prev: ReservationScopedState) => ReservationScopedState) => {
      if (activeReservationIdRef.current !== targetId) return;
      setScopedState((prev) =>
        updater(prev.reservationId === targetId ? prev : createInitialScopedState(targetId)),
      );
    },
    [],
  );

  const isCurrentReservation = scopedState.reservationId === reservationId;
  const loading = !isCurrentReservation || scopedState.loading;
  const status = isCurrentReservation ? scopedState.status : null;
  const activeLink = isCurrentReservation ? scopedState.activeLink : null;
  const generating = isCurrentReservation ? scopedState.generating : false;
  const sending = isCurrentReservation ? scopedState.sending : false;
  const revoking = isCurrentReservation ? scopedState.revoking : false;
  const sendSuccess = isCurrentReservation ? scopedState.sendSuccess : null;
  const feedbackError = isCurrentReservation ? scopedState.feedbackError : null;
  const revokeConfirmOpen = pendingRevokeReservationId === reservationId;

  const setRevokeConfirmOpen = useCallback(
    (open: boolean) => {
      setPendingRevokeReservationId(open ? reservationId : null);
    },
    [reservationId],
  );

  const loadStatus = useCallback(
    async (targetId: string = reservationId) => {
      patchForReservation(targetId, (prev) => ({
        ...prev,
        loading: true,
        feedbackError: null,
      }));
      try {
        const res = await booking360Repository.getGuestAccessStatus(targetId);
        patchForReservation(targetId, (prev) => ({
          ...prev,
          status: res,
          loading: false,
        }));
      } catch {
        patchForReservation(targetId, (prev) => ({
          ...prev,
          status: { hasActiveLink: false, isRevoked: false },
          loading: false,
        }));
      }
    },
    [booking360Repository, patchForReservation, reservationId],
  );

  useEffect(() => {
    let active = true;
    const targetId = reservationId;
    void booking360Repository
      .getGuestAccessStatus(targetId)
      .then((res) => {
        if (!active || activeReservationIdRef.current !== targetId) return;
        setScopedState((prev) => ({
          ...(prev.reservationId === targetId ? prev : createInitialScopedState(targetId)),
          status: res,
          loading: false,
          feedbackError: null,
        }));
      })
      .catch(() => {
        if (!active || activeReservationIdRef.current !== targetId) return;
        setScopedState((prev) => ({
          ...(prev.reservationId === targetId ? prev : createInitialScopedState(targetId)),
          status: { hasActiveLink: false, isRevoked: false },
          loading: false,
          feedbackError: null,
        }));
      });
    return () => {
      active = false;
    };
  }, [booking360Repository, reservationId]);

  const handleGenerateLink = async () => {
    const targetId = reservationId;
    try {
      patchForReservation(targetId, (prev) => ({
        ...prev,
        generating: true,
        feedbackError: null,
        sendSuccess: null,
      }));
      const res = await booking360Repository.generateGuestAccess(targetId);

      const fullUrl = res.guestAccessLink.startsWith("http")
        ? res.guestAccessLink
        : `${typeof window !== "undefined" ? window.location.origin : ""}${res.guestAccessLink}`;

      patchForReservation(targetId, (prev) => ({
        ...prev,
        activeLink: fullUrl,
        status: {
          hasActiveLink: true,
          expiresAtUtc: res.expiresAtUtc,
          isRevoked: false,
        },
      }));
    } catch (err: any) {
      patchForReservation(targetId, (prev) => ({
        ...prev,
        feedbackError: err?.message || "Failed to generate guest link.",
      }));
    } finally {
      patchForReservation(targetId, (prev) => ({
        ...prev,
        generating: false,
      }));
    }
  };

  const tokenMatch = activeLink
    ? activeLink.match(/#([^&]+)/) || activeLink.match(/\/guest\/booking\/([^/?#]+)/)
    : null;
  const token = tokenMatch
    ? tokenMatch[1]
    : (activeLink?.split("#")[1] ?? activeLink?.split("/").pop() ?? "");
  const pin = deriveAccessPin(token || reservationId);
  const guestPortalUrl = token
    ? `/guest/booking/${token}`
    : activeLink || `/guest/booking/${reservationId}`;

  const handleCopyLink = () => {
    const textToCopy = guestPortalUrl || activeLink;
    if (!textToCopy) return;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyPin = () => {
    if (!pin) return;
    navigator.clipboard.writeText(pin);
    setCopiedPin(true);
    setTimeout(() => setCopiedPin(false), 2000);
  };

  const handleSendLink = async () => {
    const targetId = reservationId;
    if (loading || (!activeLink && !(status?.hasActiveLink && !status?.isRevoked))) {
      return;
    }
    try {
      patchForReservation(targetId, (prev) => ({
        ...prev,
        sending: true,
        feedbackError: null,
        sendSuccess: null,
      }));
      const res = await booking360Repository.sendGuestLink(targetId, customerEmail || undefined);

      if (res.sent) {
        patchForReservation(targetId, (prev) => ({
          ...prev,
          sendSuccess: `Guest link dispatched to ${res.recipient || "customer"}.`,
        }));
      } else {
        patchForReservation(targetId, (prev) => ({
          ...prev,
          feedbackError:
            "Email delivery could not be completed. You can copy and share the link manually.",
        }));
      }
    } catch (err: any) {
      patchForReservation(targetId, (prev) => ({
        ...prev,
        feedbackError: err?.message || "Failed to dispatch guest link.",
      }));
    } finally {
      patchForReservation(targetId, (prev) => ({
        ...prev,
        sending: false,
      }));
    }
  };

  const requestRevokeLink = () => {
    setPendingRevokeReservationId(reservationId);
  };

  const handleRevokeLink = async () => {
    const targetId = pendingRevokeReservationId;
    if (!targetId || targetId !== reservationId) {
      setPendingRevokeReservationId(null);
      return;
    }
    try {
      patchForReservation(targetId, (prev) => ({
        ...prev,
        revoking: true,
        feedbackError: null,
        sendSuccess: null,
      }));
      await booking360Repository.revokeGuestAccess(targetId, "Revoked by operator");
      patchForReservation(targetId, (prev) => ({
        ...prev,
        activeLink: null,
      }));
      await loadStatus(targetId);
    } catch (err: any) {
      patchForReservation(targetId, (prev) => ({
        ...prev,
        feedbackError: err?.message || "Failed to revoke guest link.",
      }));
    } finally {
      patchForReservation(targetId, (prev) => ({
        ...prev,
        revoking: false,
      }));
      setPendingRevokeReservationId((current) => (current === targetId ? null : current));
    }
  };

  return {
    loading,
    status,
    activeLink,
    guestPortalUrl,
    pin,
    copied,
    copiedPin,
    generating,
    sending,
    revoking,
    revokeConfirmOpen,
    setRevokeConfirmOpen,
    sendSuccess,
    feedbackError,
    handleGenerateLink,
    handleCopyLink,
    handleCopyPin,
    handleSendLink,
    requestRevokeLink,
    handleRevokeLink,
  };
}
