import { AdjustBalanceModal } from "../components/AdjustBalanceModal";
import { OpeningBalanceModal } from "../components/OpeningBalanceModal";
import { CalculateEntitlementModal } from "../components/CalculateEntitlementModal";
import { LeaveTypeModal } from "../components/LeaveTypeModal";
import { PublicHolidayModal } from "../components/PublicHolidayModal";
import { SubmitLeaveRequestModal } from "../components/SubmitLeaveRequestModal";
import { LeaveDecisionModal } from "../components/LeaveDecisionModal";
import { CarryoverModal } from "../components/CarryoverModal";
import { LeaveSettlementModal } from "../components/LeaveSettlementModal";
import type { LeavePanelProps } from "./LeavePanelProps";
export function LeaveDialogs({ vm }: LeavePanelProps) {
  return (
    <>
      {vm.submitRequestModalOpen && (
        <SubmitLeaveRequestModal
          isOpen={vm.submitRequestModalOpen}
          onClose={() => vm.setSubmitRequestModalOpen(false)}
          onSubmit={vm.submitLeaveRequest}
          isLoading={vm.isSubmittingRequest}
          leaveTypes={vm.leaveTypes}
          onCalculateWorkingDays={vm.calculateWorkingDays}
        />
      )}
      {vm.decisionModalAction && (
        <LeaveDecisionModal
          isOpen={!!vm.decisionModalAction}
          onClose={() => {
            vm.setDecisionModalAction(null);
            vm.setDecisionModalRequest(null);
          }}
          onConfirm={vm.executeDecision}
          isLoading={vm.isExecutingDecision}
          action={vm.decisionModalAction}
          request={vm.decisionModalRequest}
        />
      )}
      {vm.adjustModalOpen && (
        <AdjustBalanceModal
          key={vm.adjustModalStaff?.staffMemberId ?? "pick-staff"}
          staffBalance={vm.adjustModalStaff}
          year={vm.selectedYear}
          isOpen={vm.adjustModalOpen}
          onClose={vm.closeAdjustModal}
          onSubmit={vm.adjustBalance}
          isLoading={vm.isAdjusting}
        />
      )}
      {vm.openingModalOpen && (
        <OpeningBalanceModal
          key={vm.openingModalStaff?.staffMemberId ?? "pick-staff"}
          staffBalance={vm.openingModalStaff}
          year={vm.selectedYear}
          isOpen={vm.openingModalOpen}
          onClose={vm.closeOpeningModal}
          onSubmit={vm.setOpeningBalance}
          isLoading={vm.isSettingOpening}
        />
      )}
      {vm.entitlementModalOpen && (
        <CalculateEntitlementModal
          key={vm.entitlementModalStaff?.staffMemberId ?? "pick-staff"}
          staffBalance={vm.entitlementModalStaff}
          year={vm.selectedYear}
          isOpen={vm.entitlementModalOpen}
          onClose={vm.closeEntitlementModal}
          onSubmit={vm.calculateEntitlement}
          onPreview={vm.previewEntitlement}
          isLoading={vm.isCalculatingEntitlement}
        />
      )}
      {vm.leaveTypeModalOpen && (
        <LeaveTypeModal
          key={vm.editingLeaveType?.id ?? "create"}
          leaveType={vm.editingLeaveType}
          isOpen={vm.leaveTypeModalOpen}
          onClose={() => {
            vm.setLeaveTypeModalOpen(false);
            vm.setEditingLeaveType(null);
          }}
          onSubmit={vm.saveLeaveType}
          isLoading={vm.isSavingLeaveType}
        />
      )}
      {vm.holidayModalOpen && (
        <PublicHolidayModal
          key={vm.editingHoliday?.id ?? "create"}
          holiday={vm.editingHoliday}
          isOpen={vm.holidayModalOpen}
          onClose={() => {
            vm.setHolidayModalOpen(false);
            vm.setEditingHoliday(null);
          }}
          onSubmit={vm.saveHoliday}
          isLoading={vm.isSavingHoliday}
          branches={vm.branches}
        />
      )}
      {vm.carryoverModalOpen && (
        <CarryoverModal
          isOpen={vm.carryoverModalOpen}
          onClose={() => vm.setCarryoverModalOpen(false)}
          onExecute={vm.executeCarryover}
          isLoading={vm.isExecutingCarryover}
          currentYear={vm.selectedYear}
        />
      )}
      {vm.settlementModalStaff && (
        <LeaveSettlementModal
          isOpen={!!vm.settlementModalStaff}
          onClose={() => vm.setSettlementModalStaff(null)}
          onRecord={vm.recordSettlement}
          isLoading={vm.isRecordingSettlement}
          staffMember={vm.settlementModalStaff}
        />
      )}
    </>
  );
}
