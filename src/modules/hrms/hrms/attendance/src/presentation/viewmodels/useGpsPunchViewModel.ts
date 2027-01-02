import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { hrmsContainer } from "@modules/hrms/di";

export function useGpsPunchViewModel(open: boolean, onSuccess: () => void, onClose: () => void) {
  const { t } = useI18n();
  const tenantScope = useCurrentTenantId() ?? "platform";
  const toast = useEnhancedToast();

  const [staffMemberId, setStaffMemberId] = useState("");
  const [constructionSiteId, setConstructionSiteId] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [accuracyMeters, setAccuracyMeters] = useState("10");
  const [flagForReview, setFlagForReview] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const [geoStatus, setGeoStatus] = useState("");
  const [geoLocked, setGeoLocked] = useState(false);
  const [busy, setBusy] = useState(false);

  const sitesQ = useQuery({
    queryKey: ["hrms-sites-gps", tenantScope],
    queryFn: () => hrmsContainer.projectsRepository.listSites(),
    enabled: open,
  });

  const captureLocation = () => {
    if (!navigator.geolocation) {
      setGeoLocked(false);
      setGeoStatus(t("attendance.gps.unavailable"));
      return;
    }
    setGeoLocked(false);
    setGeoStatus(t("attendance.gps.capturing"));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const accuracy = Math.round(pos.coords.accuracy);
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setAccuracyMeters(String(accuracy));
        setGeoLocked(true);
        setGeoStatus(t("attendance.gps.locked", { accuracy }));
      },
      (err) => {
        setGeoLocked(false);
        setGeoStatus(t("attendance.gps.locationError", { message: err.message }));
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const submitPunch = async (mode: "in" | "out") => {
    if (!staffMemberId || !latitude || !longitude) {
      toast.error(t("attendance.gps.validationError"));
      return;
    }
    setBusy(true);
    try {
      const payload = {
        staffMemberId,
        constructionSiteId: constructionSiteId || undefined,
        latitude: Number(latitude),
        longitude: Number(longitude),
        accuracyMeters: accuracyMeters ? Number(accuracyMeters) : undefined,
        flagOutsideGeofenceForReview: flagForReview,
        geofenceOverrideReason: overrideReason || undefined,
        deviceInfo: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 120) : undefined,
      };
      const res =
        mode === "in"
          ? await hrmsContainer.projectsRepository.gpsCheckIn(payload)
          : await hrmsContainer.projectsRepository.gpsCheckOut(payload);
      toast.success(
        String(
          (res as { message?: string }).message ??
            t(mode === "in" ? "attendance.gps.checkInSuccess" : "attendance.gps.checkOutSuccess"),
        ),
      );
      onSuccess();
      onClose();
    } catch (e) {
      toast.error(
        e instanceof Error
          ? e.message
          : t(mode === "in" ? "attendance.gps.checkInFailed" : "attendance.gps.checkOutFailed"),
      );
    } finally {
      setBusy(false);
    }
  };

  return {
    sites: sitesQ.data ?? [],
    staffMemberId,
    setStaffMemberId,
    constructionSiteId,
    setConstructionSiteId,
    latitude,
    setLatitude,
    longitude,
    setLongitude,
    accuracyMeters,
    setAccuracyMeters,
    flagForReview,
    setFlagForReview,
    overrideReason,
    setOverrideReason,
    geoStatus,
    geoLocked,
    busy,
    captureLocation,
    submitPunch,
  };
}
