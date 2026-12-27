"use client";

import React, { useState, useEffect, useId } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { CONTACTS_PERMISSIONS } from "../../../../permission-constants";
import { usePermission } from "@core/hooks/use-permission";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { CreatePersonDialog } from "./dialogs/CreatePersonDialog";
import { CreateOrganizationDialog } from "./dialogs/CreateOrganizationDialog";
import { useContactPickerViewModel } from "../viewmodels/useContactPickerViewModel";
import {
  User,
  Building,
  Search,
  Check,
  Plus,
  X,
  ChevronDown,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import type { ContactLookup } from "../../domain/entities/Contact";
import type {
  CreatePersonParams,
  CreateOrganizationParams,
} from "../../domain/interfaces/IContactRepository";

/**
 * Authoritative selection shape returned by ContactPicker to consumers (CRM, Venue, etc.)
 * Strictly uses canonical encrypted ContactId and safe name projections.
 * Sensitive fields (phone, email, minor status) are stripped.
 */
export interface ContactSelectionResult {
  id: string; // Canonical encrypted ContactId
  type: "Person" | "Organization";
  displayName: string;
  fullName?: string | null;
  legalName?: string | null;
}

/**
 * Props for the ContactPicker lookup component
 */
export interface ContactPickerProps {
  value?: ContactSelectionResult | null;
  onSelect: (contact: ContactSelectionResult | null) => void;
  filterType?: "all" | "Person" | "Organization";
  placeholder?: string;
  disabled?: boolean;
  allowCreate?: boolean;
  className?: string;
  label?: string;
  error?: string;
  required?: boolean;
  excludeId?: string;
}

/**
 * Enterprise contact picker combobox with search, pagination, and quick-create support.
 */
export const ContactPicker = React.memo(function ContactPicker({
  value,
  onSelect,
  filterType = "all",
  placeholder,
  disabled = false,
  allowCreate = true,
  className = "",
  label,
  error,
  required = false,
  excludeId,
}: ContactPickerProps) {
  const { t } = useI18n();
  const triggerId = useId();
  const labelId = `${triggerId}-label`;

  // Dialog & popover states
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "Person" | "Organization">(filterType);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [isCreatePersonOpen, setIsCreatePersonOpen] = useState(false);
  const [isCreateOrgOpen, setIsCreateOrgOpen] = useState(false);

  // Debounce search term to protect backend query pipeline
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 250);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Keep type filter in sync if prop changes
  useEffect(() => {
    setTypeFilter(filterType);
  }, [filterType]);

  // Authorization checks
  const canContactsCreate = usePermission(CONTACTS_PERMISSIONS.CONTACT_CREATE);
  const canPersonCreate = usePermission(CONTACTS_PERMISSIONS.PERSON_PROFILE_CREATE);
  const canOrgCreate = usePermission(CONTACTS_PERMISSIONS.ORGANIZATION_PROFILE_CREATE);

  const canAddPerson =
    allowCreate && canContactsCreate && canPersonCreate && filterType !== "Organization";
  const canAddOrg = allowCreate && canContactsCreate && canOrgCreate && filterType !== "Person";

  // ViewModel: Search existing contacts via typed lookup endpoints
  const { data, isLoading, queryError, refetch, createPerson, createOrganization } =
    useContactPickerViewModel({
      debouncedSearch,
      typeFilter,
      isOpen,
    });

  const rawContacts: ContactLookup[] = data?.items ?? [];
  const contacts = excludeId ? rawContacts.filter((p) => p.id !== excludeId) : rawContacts;

  // Reset highlighted index on search, filter, open, or data change
  useEffect(() => {
    setHighlightedIndex(-1);
  }, [debouncedSearch, typeFilter, isOpen, data]);

  // Scroll active option into view on keyboard navigation
  useEffect(() => {
    if (highlightedIndex >= 0) {
      const el = document.getElementById(`contact-option-${highlightedIndex}`);
      el?.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIndex]);

  const handleSelectContact = (contact: ContactLookup) => {
    const result: ContactSelectionResult = {
      id: contact.id,
      type: contact.type,
      displayName: contact.displayName,
      fullName: contact.fullName ?? undefined,
      legalName: contact.legalName ?? undefined,
    };
    onSelect(result);
    setIsOpen(false);
    setSearchTerm("");
    setHighlightedIndex(-1);
  };

  const handleClearSelection = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (contacts.length === 0) {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < 0 || prev >= contacts.length - 1 ? 0 : prev + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev <= 0 ? contacts.length - 1 : prev - 1));
    } else if (e.key === "Enter") {
      if (highlightedIndex >= 0 && highlightedIndex < contacts.length) {
        e.preventDefault();
        handleSelectContact(contacts[highlightedIndex]);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  // Creation handlers
  const handleCreatePersonSubmit = async (params: CreatePersonParams): Promise<string> => {
    const contactId = await createPerson(params);
    const newSelection: ContactSelectionResult = {
      id: contactId,
      type: "Person",
      displayName: params.displayName?.trim() || params.fullName.trim(),
      fullName: params.fullName.trim(),
    };
    onSelect(newSelection);
    setIsOpen(false);
    return contactId;
  };

  const handleCreateOrgSubmit = async (params: CreateOrganizationParams): Promise<string> => {
    const contactId = await createOrganization(params);
    const newSelection: ContactSelectionResult = {
      id: contactId,
      type: "Organization",
      displayName: params.displayName?.trim() || params.legalName.trim(),
      legalName: params.legalName.trim(),
    };
    onSelect(newSelection);
    setIsOpen(false);
    return contactId;
  };

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <Label
          id={labelId}
          htmlFor={triggerId}
          className="flex items-center gap-1 text-xs font-medium text-nx-ink"
        >
          <span>{label}</span>
          {required && (
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          )}
        </Label>
      )}

      {/* ── Trigger / Selected View ───────────────────────────────── */}
      <Popover open={isOpen} onOpenChange={setIsOpen} modal={false}>
        <div
          className={`flex min-h-[42px] w-full items-center rounded-xl border bg-nx-surface transition-colors ${
            error
              ? "border-destructive/60 focus-within:ring-1 focus-within:ring-destructive"
              : "border-nx-line hover:border-nx-line-hi focus-within:border-nx-accent"
          } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
        >
          <PopoverTrigger asChild disabled={disabled}>
            <Button
              type="button"
              id={triggerId}
              variant="ghost"
              role="combobox"
              data-testid="contact-picker-trigger"
              aria-expanded={isOpen}
              aria-haspopup="listbox"
              aria-controls={isOpen ? "contact-picker-listbox" : undefined}
              aria-labelledby={label ? labelId : undefined}
              disabled={disabled}
              onKeyDown={(e) => {
                if (disabled) return;
                if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
                  if (!isOpen) {
                    e.preventDefault();
                    setIsOpen(true);
                  }
                }
              }}
              className="flex h-auto min-h-[40px] min-w-0 flex-1 items-center justify-between gap-2 whitespace-normal rounded-xl bg-transparent px-3 py-2 text-start text-xs font-normal text-nx-ink hover:bg-transparent disabled:border-transparent disabled:bg-transparent"
            >
              {value ? (
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                      value.type === "Person"
                        ? "bg-info/10 text-info"
                        : "bg-success/10 text-success"
                    }`}
                  >
                    {value.type === "Person" ? (
                      <User className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Building className="h-4 w-4" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col text-start">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="truncate font-semibold text-nx-ink">
                        {value.displayName || value.fullName || value.legalName || "—"}
                      </span>
                      <Badge variant="outline" className="border-nx-line h-4 px-1 py-0 text-[9px]">
                        {value.type === "Person"
                          ? t("contact.picker.typeFilterPerson") || "Person"
                          : t("contact.picker.typeFilterOrg") || "Organization"}
                      </Badge>
                    </div>
                    {value.displayName &&
                      ((value.fullName && value.fullName !== value.displayName) ||
                        (value.legalName && value.legalName !== value.displayName)) && (
                        <span className="truncate text-[11px] text-nx-ink-3">
                          {value.fullName || value.legalName}
                        </span>
                      )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-nx-ink-3">
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {placeholder ||
                      t("contact.picker.searchPlaceholder") ||
                      "Search contacts by name..."}
                  </span>
                </div>
              )}

              <ChevronDown className="ms-1 h-4 w-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
            </Button>
          </PopoverTrigger>

          {value && !disabled && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="me-1.5 h-7 w-7 shrink-0 rounded-full text-nx-ink-3 hover:text-nx-ink"
              onClick={handleClearSelection}
              aria-label={t("contact.picker.clearSelection") || "Clear"}
              title={t("contact.picker.clearSelection") || "Clear"}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>

        {/* ── Search & Selection Popover Content ──────────────────────── */}
        <PopoverContent
          align="start"
          className="border-nx-line shadow-nx-popover w-[calc(100vw-2rem)] max-w-[420px] overflow-hidden rounded-2xl border bg-nx-surface p-0 sm:w-[420px]"
        >
          {/* Header & Search Bar */}
          <div className="border-nx-line bg-nx-raised space-y-2 border-b p-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-3 top-2.5 h-3.5 w-3.5 text-nx-ink-3"
                aria-hidden="true"
              />
              <Input
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setHighlightedIndex(-1);
                }}
                onKeyDown={handleKeyDown}
                placeholder={t("contact.picker.searchPlaceholder") || "Search contacts by name..."}
                aria-label={t("contact.picker.searchPlaceholder") || "Search contacts by name..."}
                className="border-nx-line h-9 bg-nx-surface ps-9 pe-8 text-xs"
                data-testid="contact-picker-search-input"
                role="combobox"
                aria-expanded={isOpen}
                aria-haspopup="listbox"
                aria-controls="contact-picker-listbox"
                aria-activedescendant={
                  highlightedIndex >= 0 && highlightedIndex < contacts.length
                    ? `contact-option-${highlightedIndex}`
                    : undefined
                }
              />
              {searchTerm && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("contact.picker.clearSelection") || "Clear"}
                  className="absolute end-1.5 top-1.5 h-6 w-6 p-0 text-nx-ink-3"
                  onClick={() => {
                    setSearchTerm("");
                    setHighlightedIndex(-1);
                  }}
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </Button>
              )}
            </div>

            {/* Filter Pills (if all allowed) */}
            {filterType === "all" && (
              <div className="flex items-center gap-1.5 pt-1">
                <Button
                  type="button"
                  variant={typeFilter === "all" ? "default" : "outline"}
                  size="sm"
                  className="h-6 rounded-full px-2.5 text-[11px]"
                  onClick={() => setTypeFilter("all")}
                >
                  {t("contact.picker.typeFilterAll") || "All"}
                </Button>
                <Button
                  type="button"
                  variant={typeFilter === "Person" ? "default" : "outline"}
                  size="sm"
                  className="h-6 gap-1 rounded-full px-2.5 text-[11px]"
                  onClick={() => setTypeFilter("Person")}
                >
                  <User className="h-3 w-3" />
                  <span>{t("contact.picker.typeFilterPerson") || "People"}</span>
                </Button>
                <Button
                  type="button"
                  variant={typeFilter === "Organization" ? "default" : "outline"}
                  size="sm"
                  className="h-6 gap-1 rounded-full px-2.5 text-[11px]"
                  onClick={() => setTypeFilter("Organization")}
                >
                  <Building className="h-3 w-3" />
                  <span>{t("contact.picker.typeFilterOrg") || "Organizations"}</span>
                </Button>
              </div>
            )}
          </div>

          {/* Results List or Error State */}
          {queryError ? (
            <div className="space-y-2.5 p-6 text-center">
              <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <AlertCircle className="h-4 w-4" />
              </div>
              <p className="text-xs text-destructive">
                {queryError instanceof Error && queryError.message.includes("403")
                  ? t("contact.picker.permissionDenied") ||
                    "Permission denied: viewing contacts requires contacts.view"
                  : t("contact.picker.searchError") || "Unable to load contacts"}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-nx-line h-7 gap-1 text-xs"
                onClick={() => refetch()}
              >
                <RefreshCw className="h-3 w-3" />
                <span>{t("contact.picker.retry") || "Retry"}</span>
              </Button>
            </div>
          ) : (
            <div
              id="contact-picker-listbox"
              role="listbox"
              className="divide-nx-line custom-scrollbar max-h-[260px] divide-y overflow-y-auto p-1"
            >
              {isLoading ? (
                <div className="flex items-center justify-center gap-2 p-8 text-xs text-nx-ink-3">
                  <Loader2 className="h-4 w-4 animate-spin text-nx-accent" />
                  <span>Searching contacts...</span>
                </div>
              ) : contacts.length === 0 ? (
                <div className="space-y-2 p-6 text-center">
                  <div className="bg-nx-raised mx-auto flex h-10 w-10 items-center justify-center rounded-full text-nx-ink-3">
                    <Search className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-nx-ink">
                      {t("contact.picker.noResults") || "No contacts found"}
                    </p>
                    <p className="text-[11px] text-nx-ink-3">
                      {t("contact.picker.noResultsDesc") ||
                        "Try adjusting your search query or register a new contact below."}
                    </p>
                  </div>
                </div>
              ) : (
                contacts.map((p, idx) => {
                  const isSelected = value?.id === p.id;
                  const isHighlighted = highlightedIndex === idx;
                  return (
                    <Button
                      key={p.id}
                      type="button"
                      variant="ghost"
                      id={`contact-option-${idx}`}
                      data-testid={`contact-option-${idx}`}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectContact(p)}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      className={`group flex h-auto w-full items-center justify-between whitespace-normal rounded-xl p-2.5 text-start font-normal transition-colors ${
                        isHighlighted
                          ? "border border-nx-accent bg-nx-accent-wash hover:bg-nx-accent-wash"
                          : isSelected
                            ? "border border-nx-line-hi bg-nx-accent-wash hover:bg-nx-accent-wash"
                            : "border border-transparent hover:bg-nx-raised"
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <div
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                            p.type === "Person"
                              ? "bg-info/10 text-info"
                              : "bg-success/10 text-success"
                          }`}
                        >
                          {p.type === "Person" ? (
                            <User className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Building className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </div>
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate text-xs font-semibold text-nx-ink">
                            {p.displayName}
                          </span>
                          <div className="flex items-center gap-1.5 text-[10px] text-nx-ink-3">
                            <span>
                              {p.type === "Person"
                                ? t("contact.picker.typeFilterPerson") || "Person"
                                : t("contact.picker.typeFilterOrg") || "Organization"}
                            </span>
                            {(p.fullName || p.legalName) && (
                              <span className="max-w-[200px] truncate opacity-70">
                                • {p.type === "Person" ? p.fullName : p.legalName}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {isSelected ? (
                        <Check
                          className="ms-2 h-4 w-4 shrink-0 text-nx-accent"
                          aria-hidden="true"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="inline-flex h-7 items-center px-2 text-[11px] font-medium text-nx-accent opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                        >
                          {t("contact.picker.selectAction") || "Select"}
                        </span>
                      )}
                    </Button>
                  );
                })
              )}
            </div>
          )}

          {/* Creation Actions Footer */}
          {(canAddPerson || canAddOrg) && (
            <div className="border-nx-line bg-nx-raised flex items-center gap-2 border-t p-2">
              {canAddPerson && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-nx-line h-8 flex-1 gap-1.5 bg-nx-surface text-xs"
                  onClick={() => {
                    setIsOpen(false);
                    setIsCreatePersonOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5 text-info" />
                  <span>{t("contact.picker.newPerson") || "New Person"}</span>
                </Button>
              )}

              {canAddOrg && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-nx-line h-8 flex-1 gap-1.5 bg-nx-surface text-xs"
                  onClick={() => {
                    setIsOpen(false);
                    setIsCreateOrgOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5 text-success" />
                  <span>{t("contact.picker.newOrg") || "New Organization"}</span>
                </Button>
              )}
            </div>
          )}
        </PopoverContent>
      </Popover>

      {/* Field Error State */}
      {error && (
        <div className="flex items-center gap-1 pt-0.5 text-[11px] text-destructive">
          <AlertCircle className="h-3 w-3 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ── Modals for Inline Creation ─────────────────────────────── */}
      <CreatePersonDialog
        open={isCreatePersonOpen}
        onOpenChange={setIsCreatePersonOpen}
        onSubmit={handleCreatePersonSubmit}
      />

      <CreateOrganizationDialog
        open={isCreateOrgOpen}
        onOpenChange={setIsCreateOrgOpen}
        onSubmit={handleCreateOrgSubmit}
      />
    </div>
  );
});
