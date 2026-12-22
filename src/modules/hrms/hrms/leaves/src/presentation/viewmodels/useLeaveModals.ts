import { useState } from "react";
import type { LeaveType } from "../../domain/entities/LeaveType";
import type { PublicHoliday } from "../../domain/entities/PublicHoliday";
import type { LeaveBalance } from "../../domain/entities/LeaveBalance";
import type { LeaveRequest } from "../../domain/entities/LeaveRequest";

export function useLeaveModals() {
  const [adjustModalOpen, setAdjustModalOpen] = useState<boolean>(false);
  const [adjustModalStaff, setAdjustModalStaff] = useState<LeaveBalance | null>(null);
  const [openingModalOpen, setOpeningModalOpen] = useState<boolean>(false);
  const [openingModalStaff, setOpeningModalStaff] = useState<LeaveBalance | null>(null);
  const [entitlementModalOpen, setEntitlementModalOpen] = useState<boolean>(false);
  const [entitlementModalStaff, setEntitlementModalStaff] = useState<LeaveBalance | null>(null);

  const [leaveTypeModalOpen, setLeaveTypeModalOpen] = useState<boolean>(false);
  const [editingLeaveType, setEditingLeaveType] = useState<LeaveType | null>(null);

  const [holidayModalOpen, setHolidayModalOpen] = useState<boolean>(false);
  const [editingHoliday, setEditingHoliday] = useState<PublicHoliday | null>(null);

  const [submitRequestModalOpen, setSubmitRequestModalOpen] = useState<boolean>(false);
  const [decisionModalAction, setDecisionModalAction] = useState<
    "approve" | "reject" | "cancel" | null
  >(null);
  const [decisionModalRequest, setDecisionModalRequest] = useState<LeaveRequest | null>(null);

  const [carryoverModalOpen, setCarryoverModalOpen] = useState<boolean>(false);
  const [settlementModalStaff, setSettlementModalStaff] = useState<{
    staffMemberId: string;
    employeeCode: string;
    fullName: string;
    remainingDays: number;
    year: number;
  } | null>(null);
  return {
    adjustModalOpen,
    setAdjustModalOpen,
    adjustModalStaff,
    setAdjustModalStaff,
    openingModalOpen,
    setOpeningModalOpen,
    openingModalStaff,
    setOpeningModalStaff,
    entitlementModalOpen,
    setEntitlementModalOpen,
    entitlementModalStaff,
    setEntitlementModalStaff,
    leaveTypeModalOpen,
    setLeaveTypeModalOpen,
    editingLeaveType,
    setEditingLeaveType,
    holidayModalOpen,
    setHolidayModalOpen,
    editingHoliday,
    setEditingHoliday,
    submitRequestModalOpen,
    setSubmitRequestModalOpen,
    decisionModalAction,
    setDecisionModalAction,
    decisionModalRequest,
    setDecisionModalRequest,
    carryoverModalOpen,
    setCarryoverModalOpen,
    settlementModalStaff,
    setSettlementModalStaff,
  };
}
