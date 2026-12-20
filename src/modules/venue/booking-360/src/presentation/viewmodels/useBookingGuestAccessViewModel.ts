"use client";

import { useState, useCallback, useEffect } from "react";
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

export function useBookingGuestAccessViewModel({
  reservationId,
  customerEmail,
}: UseBookingGuestAccessViewModelProps) {
  const { booking360Repository } = getVenueContainer();

  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<GuestAccessStatus | null>(null);
  const [activeLink, setActiveLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [revokeConfirmOpen, setRevokeConfirmOpen] = useState(false);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      setLoading(true);
      setFeedbackError(null);
      const res = await booking360Repository.getGuestAccessStatus(reservationId);
      setStatus(res);
    } catch {
      setStatus({
        hasActiveLink: false,
        isRevoked: false,
      });
    } finally {
      setLoading(false);
    }
  }, [booking360Repository, reservationId]);

  useEffect(() => {
    let active = true;
    void booking360Repository
      .getGuestAccessStatus(reservationId)
      .then((res) => {
        if (!active) return;
        setStatus(res);
      })
      .catch(() => {
        if (!active) return;
        setStatus({
          hasActiveLink: false,
          isRevoked: false,
        });
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [booking360Repository, reservationId]);

  const handleGenerateLink = async () => {
    try {
      setGenerating(true);
      setFeedbackError(null);
      setSendSuccess(null);
      const res = await booking360Repository.generateGuestAccess(reservationId);

      const fullUrl = res.guestAccessLink.startsWith("http")
        ? res.guestAccessLink
        : `${typeof window !== "undefined" ? window.location.origin : ""}${res.guestAccessLink}`;

      setActiveLink(fullUrl);
      setStatus({
        hasActiveLink: true,
        expiresAtUtc: res.expiresAtUtc,
        isRevoked: false,
      });
    } catch (err: any) {
      setFeedbackError(err?.message || "Failed to generate guest link.");
    } finally {
      setGenerating(false);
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
    try {
      setSending(true);
      setFeedbackError(null);
      setSendSuccess(null);
      const res = await booking360Repository.sendGuestLink(
        reservationId,
        customerEmail || undefined,
      );

      if (res.sent) {
        setSendSuccess(`Guest link dispatched to ${res.recipient || "customer"}.`);
      } else {
        setFeedbackError(
          "Email delivery could not be completed. You can copy and share the link manually.",
        );
      }
    } catch (err: any) {
      setFeedbackError(err?.message || "Failed to dispatch guest link.");
    } finally {
      setSending(false);
    }
  };

  const requestRevokeLink = () => {
    setRevokeConfirmOpen(true);
  };

  const handleRevokeLink = async () => {
    try {
      setRevoking(true);
      setFeedbackError(null);
      setSendSuccess(null);
      await booking360Repository.revokeGuestAccess(reservationId, "Revoked by operator");
      setActiveLink(null);
      await loadStatus();
    } catch (err: any) {
      setFeedbackError(err?.message || "Failed to revoke guest link.");
    } finally {
      setRevoking(false);
      setRevokeConfirmOpen(false);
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
