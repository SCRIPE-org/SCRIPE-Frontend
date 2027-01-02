"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { hrmsContainer } from "../../../../di";
import type { WorkSchedule } from "../../domain/entities/WorkSchedule";
import type { WorkScheduleFormData } from "../components/WorkScheduleModal";

export function useWorkSchedulesViewModel() {
  const tenantId = useCurrentTenantId();
  const { t } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const repo = hrmsContainer.workScheduleRepository;

  const [items, setItems] = useState<WorkSchedule[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WorkSchedule | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const prevTenantRef = useRef<string | null>(tenantId);
  useEffect(() => {
    if (prevTenantRef.current === tenantId) return;
    prevTenantRef.current = tenantId;
    setItems([]);
    setTotalCount(0);
    setEditingItem(null);
    setDeletingId(null);
    setPage(1);
  }, [tenantId]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await repo.getAll({
        page,
        pageSize,
        search: search.trim() || undefined,
        isActive: isActiveFilter,
      });
      setItems(res.items);
      setTotalCount(res.totalCount);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load work schedules";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [repo, page, pageSize, search, isActiveFilter, tenantId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingItem(null);
    setSaveError(null);
    setIsModalOpen(true);
  };

  const openEditModal = async (item: WorkSchedule) => {
    setEditingItem(item);
    setSaveError(null);
    setIsModalOpen(true);
    try {
      const full = await repo.getById(item.id);
      if (full) {
        setEditingItem(full);
      }
    } catch {
      // Keep the hydrated list item if detail fetch fails
    }
  };

  const handleSave = async (formData: WorkScheduleFormData) => {
    if (!formData.name.trim() || !formData.code.trim()) {
      setSaveError("Schedule name and code are required.");
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    try {
      const payload = {
        name: formData.name.trim(),
        code: formData.code.trim(),
        description: formData.description.trim() || null,
        isActive: formData.isActive,
        graceLateMinutes: formData.graceLateMinutes,
        graceEarlyDepartureMinutes: formData.graceEarlyDepartureMinutes,
        days: formData.days.map((d) => ({
          dayOfWeek: d.dayOfWeek,
          isWorkingDay: d.isWorkingDay,
          startTime: d.isWorkingDay ? (d.startTime ? `${d.startTime}:00` : null) : null,
          endTime: d.isWorkingDay ? (d.endTime ? `${d.endTime}:00` : null) : null,
          breakMinutes: d.isWorkingDay ? d.breakMinutes : 0,
        })),
      };

      if (editingItem) {
        await repo.update(editingItem.id, payload);
      } else {
        await repo.create(payload);
      }

      setIsModalOpen(false);
      toastSuccess({
        title: t("common.success"),
        description: editingItem
          ? t("workSchedules.updateSchedule")
          : t("workSchedules.createSchedule"),
      });
      await loadData();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save work schedule";
      setSaveError(message);
      toastError(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    setIsDeleting(true);
    try {
      await repo.delete(deletingId);
      setDeletingId(null);
      toastSuccess({
        title: t("common.success"),
        description: t("workSchedules.deleteScheduleBtn"),
      });
      await loadData();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to delete work schedule";
      setError(message);
      toastError(message);
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    items,
    totalCount,
    page,
    setPage,
    pageSize,
    setPageSize,
    search,
    setSearch,
    isActiveFilter,
    setIsActiveFilter,
    isLoading,
    error,
    isModalOpen,
    setIsModalOpen,
    editingItem,
    openCreateModal,
    openEditModal,
    isSaving,
    saveError,
    handleSave,
    deletingId,
    setDeletingId,
    isDeleting,
    handleDelete,
    loadData,
  };
}
