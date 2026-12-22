"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { hrmsContainer } from "../../../../di";
import type { JobGrade } from "../../domain/entities/JobGrade";

export interface JobGradeFormData {
  code: string;
  label: string;
  level: number;
  description: string;
  isActive: boolean;
}

export function useJobGradesViewModel() {
  const tenantId = useCurrentTenantId();
  const { t } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const repo = hrmsContainer.jobGradeRepository;

  const [items, setItems] = useState<JobGrade[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<JobGrade | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<JobGradeFormData>({
    code: "",
    label: "",
    level: 1,
    description: "",
    isActive: true,
  });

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
      const message = err instanceof Error ? err.message : "Failed to load job grades";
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
    setFormData({
      code: "",
      label: "",
      level: 1,
      description: "",
      isActive: true,
    });
    setSaveError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: JobGrade) => {
    setEditingItem(item);
    setFormData({
      code: item.code,
      label: item.label,
      level: item.level,
      description: item.description,
      isActive: item.isActive,
    });
    setSaveError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formData.code.trim() || !formData.label.trim()) {
      setSaveError("Code and Label are required.");
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    try {
      const normalizedSortOrder = Number(formData.level);
      const sortOrder =
        Number.isFinite(normalizedSortOrder) && normalizedSortOrder >= 0
          ? Math.trunc(normalizedSortOrder)
          : 1;
      if (editingItem) {
        await repo.update(editingItem.id, {
          code: formData.code.trim(),
          label: formData.label.trim(),
          sortOrder,
          description: formData.description.trim() || null,
          isActive: formData.isActive,
        });
      } else {
        await repo.create({
          code: formData.code.trim(),
          label: formData.label.trim(),
          sortOrder,
          description: formData.description.trim() || null,
          isActive: formData.isActive,
        });
      }
      setIsModalOpen(false);
      toastSuccess({
        title: t("common.success"),
        description: editingItem ? t("jobGrades.updateBtn") : t("jobGrades.createBtn"),
      });
      await loadData();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save job grade";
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
        description: t("jobGrades.inactivateBtn"),
      });
      await loadData();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to inactivate job grade";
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
    formData,
    setFormData,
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
