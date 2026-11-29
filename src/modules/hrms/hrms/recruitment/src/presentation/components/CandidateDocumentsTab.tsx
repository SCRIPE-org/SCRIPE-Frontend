"use client";

import React, { useRef, useState } from "react";
import { Download, FileText, FolderArchive, Trash2, Upload } from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import {
  CANDIDATE_DOCUMENT_TYPES,
  type CandidateDocument,
  type UploadCandidateDocumentInput,
} from "../../domain/entities/Candidate";

interface CandidateDocumentsTabProps {
  documents: CandidateDocument[];
  canManage: boolean;
  isUploading: boolean;
  onUpload: (input: UploadCandidateDocumentInput) => Promise<unknown>;
  onDownload: (documentId: string) => Promise<void>;
  onRequestDelete: (documentId: string) => void;
}

export function CandidateDocumentsTab({
  documents,
  canManage,
  isUploading,
  onUpload,
  onDownload,
  onRequestDelete,
}: CandidateDocumentsTabProps) {
  const { t, language } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState<string>("CV");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    if (file && !title.trim()) {
      const stripped = file.name.replace(/\.[^.]+$/, "");
      setTitle(stripped);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMessage(t("recruitment.profile.documents.fileRequired"));
      return;
    }
    if (!title.trim()) {
      setErrorMessage(t("recruitment.profile.documents.titleRequired"));
      return;
    }

    setErrorMessage(null);
    try {
      await onUpload({
        file: selectedFile,
        documentType,
        title: title.trim(),
        notes: notes.trim() || null,
      });
      setSelectedFile(null);
      setTitle("");
      setNotes("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to upload document."
      );
    }
  };

  const formatDate = (iso?: string | null) => {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(language === "ar" ? "ar-EG" : "en-GB", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-nx-ink">
          {t("recruitment.profile.documents.title")}
        </h2>
        <p className="text-xs text-nx-ink-3">
          {t("recruitment.profile.documents.subtitle")}
        </p>
      </div>

      {canManage && (
        <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
          <h3 className="text-sm font-semibold text-nx-ink mb-4">
            {t("recruitment.profile.documents.uploadTitle")}
          </h3>

          <form onSubmit={handleUploadSubmit} className="space-y-4">
            {errorMessage && (
              <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                {errorMessage}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("recruitment.profile.documents.fileLabel")}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp"
                  className="border-nx-line bg-nx-surface text-nx-ink cursor-pointer"
                />
                <p className="text-[11px] text-nx-ink-3">
                  {t("recruitment.profile.documents.fileHint")}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("recruitment.profile.documents.documentType")}
                </Label>
                <Select value={documentType} onValueChange={setDocumentType}>
                  <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {CANDIDATE_DOCUMENT_TYPES.map((dt) => (
                      <SelectItem key={dt} value={dt}>
                        {t(`recruitment.documentType.${dt}`, dt)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("recruitment.profile.documents.docTitle")}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("recruitment.profile.documents.docTitlePlaceholder")}
                  dir="auto"
                  className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("recruitment.profile.documents.notes")}
                </Label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t("recruitment.profile.documents.notesPlaceholder")}
                  dir="auto"
                  className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={isUploading}
                className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
              >
                <Upload className="h-4 w-4" />
                {isUploading
                  ? t("recruitment.profile.documents.uploading")
                  : t("recruitment.profile.documents.uploadButton")}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {documents.length === 0 ? (
        <Card className="border-nx-line bg-nx-surface p-10 text-center text-nx-ink">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-nx-line bg-nx-raised text-nx-ink-3">
            <FolderArchive className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-nx-ink">
            {t("recruitment.profile.documents.emptyTitle")}
          </h3>
          <p className="mt-1 text-sm text-nx-ink-3">
            {t("recruitment.profile.documents.emptyDesc")}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {documents.map((doc) => (
            <Card
              key={doc.id}
              className="border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-nx-line bg-nx-raised text-primary">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-nx-ink truncate">
                        {doc.title}
                      </span>
                      <Badge className="border-nx-line bg-nx-raised text-nx-ink-2 text-[11px]">
                        {t(
                          `recruitment.documentType.${doc.documentType}`,
                          doc.documentType
                        )}
                      </Badge>
                    </div>
                    <p className="text-xs text-nx-ink-3 truncate" dir="ltr">
                      {doc.fileName} • {doc.formattedFileSize} •{" "}
                      {formatDate(doc.uploadedAt)}
                    </p>
                    {doc.notes && (
                      <p className="text-xs text-nx-ink-2" dir="auto">
                        {doc.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onDownload(doc.id)}
                    title={t("recruitment.profile.documents.download")}
                    aria-label={t("recruitment.profile.documents.download")}
                    className="h-8 border-nx-line text-nx-ink hover:border-nx-line-hi gap-1.5"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {t("recruitment.profile.documents.download")}
                    </span>
                  </Button>
                  {canManage && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => onRequestDelete(doc.id)}
                      title={t("recruitment.profile.documents.delete")}
                      aria-label={`${t("recruitment.profile.documents.delete")}: ${doc.title}`}
                      className="h-8 w-8 text-nx-ink-3 hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
