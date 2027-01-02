"use client";
import { useState, useCallback } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { downloadBlobFile } from "@core/common/file-download";
import { toLocalDateInputValue } from "../../../../shared/utils/hrmsDateFormat";
import { hrmsContainer } from "../../../../di";
import type { StaffDocument } from "../../domain/entities/StaffDocument";

export function useEmployeeDocuments(id: string, isCurrent: () => boolean) {
  const { t } = useI18n();
  const { error: toastError } = useEnhancedToast();
  const documentRepo = hrmsContainer.staffDocumentRepository;
  const [documents, setDocuments] = useState<StaffDocument[]>([]);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const [isUploadDocOpen, setIsUploadDocOpen] = useState(false);
  const [isSubmittingDoc, setIsSubmittingDoc] = useState(false);
  const [docSubmitError, setDocSubmitError] = useState<string | null>(null);

  const [uploadDocForm, setUploadDocForm] = useState(() => ({
    documentType: "NationalId",
    title: "",
    documentMediaId: "",
    fileName: "",
    fileSize: 1024000,
    mimeType: "application/pdf",
    issueDate: toLocalDateInputValue(),
    expiryDate: "",
    isConfidential: true,
    notes: "",
  }));

  const loadDocuments = useCallback(async () => {
    if (!isCurrent()) return;
    setIsLoadingDocuments(true);
    setDocumentsError(null);
    try {
      const list = await documentRepo.getByStaffMemberId(id);
      setDocuments(list);
    } catch (err: unknown) {
      setDocumentsError(
        err instanceof Error ? err.message : t("staffMember.profileErrors.documents"),
      );
    } finally {
      setIsLoadingDocuments(false);
    }
  }, [id, documentRepo, isCurrent, t]);

  const openUploadDoc = () => {
    setDocSubmitError(null);
    setUploadDocForm({
      documentType: "NationalId",
      title: "",
      documentMediaId: `doc-${Date.now()}`,
      fileName: "",
      fileSize: 1024000,
      mimeType: "application/pdf",
      issueDate: toLocalDateInputValue(),
      expiryDate: "",
      isConfidential: true,
      notes: "",
    });
    setIsUploadDocOpen(true);
  };

  const handleCreateDocument = async () => {
    if (!uploadDocForm.title.trim() || !uploadDocForm.fileName.trim()) {
      setDocSubmitError(t("staffMember.profileErrors.documentTitle"));
      return;
    }
    setIsSubmittingDoc(true);
    setDocSubmitError(null);
    try {
      await documentRepo.create({
        staffMemberId: id,
        documentType: uploadDocForm.documentType,
        title: uploadDocForm.title.trim(),
        documentMediaId: uploadDocForm.documentMediaId.trim() || `doc-${Date.now()}`,
        fileName: uploadDocForm.fileName.trim(),
        fileSize: uploadDocForm.fileSize || null,
        mimeType: uploadDocForm.mimeType || "application/pdf",
        issueDate: uploadDocForm.issueDate ? new Date(uploadDocForm.issueDate).toISOString() : null,
        expiryDate: uploadDocForm.expiryDate
          ? new Date(uploadDocForm.expiryDate).toISOString()
          : null,
        isConfidential: uploadDocForm.isConfidential,
        notes: uploadDocForm.notes.trim() || null,
      });
      setIsUploadDocOpen(false);
      await loadDocuments();
    } catch (err: unknown) {
      setDocSubmitError(err instanceof Error ? err.message : t("staffMember.profileErrors.upload"));
    } finally {
      setIsSubmittingDoc(false);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    try {
      await documentRepo.delete(docId);
      await loadDocuments();
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : t("staffMember.documentsSection.deleteFailed"));
    }
  };

  const handleDownloadDocument = async (doc: StaffDocument) => {
    try {
      if (typeof window === "undefined") {
        toastError(t("staffMember.documents.downloadFailed"));
        return;
      }

      const blob = await documentRepo.downloadBlob(doc.id);
      if (!isCurrent()) return;
      downloadBlobFile(blob, doc.fileName || doc.title || "staff-document");
    } catch {
      if (!isCurrent()) return;
      toastError(t("staffMember.documents.downloadFailed"));
    }
  };

  return {
    documents,
    isLoadingDocuments,
    documentsError,
    loadDocuments,
    isUploadDocOpen,
    setIsUploadDocOpen,
    isSubmittingDoc,
    docSubmitError,
    setDocSubmitError,
    uploadDocForm,
    setUploadDocForm,
    openUploadDoc,
    handleCreateDocument,
    handleDeleteDocument,
    handleDownloadDocument,
  };
}
