"use client";
import { useState, useEffect } from "react";
import { hrmsContainer } from "../../../../di";
import type { OptionItem } from "../../domain/interfaces/IStaffMemberService";

export function useEmployeeDepartments(branchId: string) {
  const repo = hrmsContainer.staffMemberRepository;
  const [options, setOptions] = useState<{ branchId: string; items: OptionItem[] } | null>(null);
  if (options && options.branchId !== branchId) setOptions(null);
  useEffect(() => {
    let pending = true;

    if (!branchId) return;
    void repo
      .getDepartmentOptions(branchId, true)
      .then((items) => {
        if (pending) setOptions({ branchId, items });
      })
      .catch((error) => {
        if (pending) console.error("Failed to load departments for branch:", error);
      });
    return () => {
      pending = false;
    };
  }, [branchId, repo]);
  return options?.branchId === branchId ? options.items : EMPTY;
}
const EMPTY: OptionItem[] = [];
