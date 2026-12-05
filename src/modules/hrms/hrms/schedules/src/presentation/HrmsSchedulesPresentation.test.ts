import { describe, expect, it } from "vitest";
import { WorkSchedule } from "../domain/entities/WorkSchedule";
import { ShiftTemplate } from "../domain/entities/ShiftTemplate";
import { WorkScheduleModel } from "../data/models/WorkScheduleModel";
import { ShiftTemplateModel } from "../data/models/ShiftTemplateModel";
import { WorkScheduleMapper } from "../data/mappers/WorkScheduleMapper";
import { ShiftTemplateMapper } from "../data/mappers/ShiftTemplateMapper";
import { en as schedulesEn } from "../../locales/schedules.en";
import { ar as schedulesAr } from "../../locales/schedules.ar";

describe("HRMS Phase 03 Sprint 01: Schedules & Shifts Presentation & Domain Gates", () => {
  describe("WorkSchedule Entity Invariants", () => {
    it("correctly models standard 5-day office schedule and computed properties", () => {
      const schedule = new WorkSchedule({
        id: "ws-guid-1",
        name: "Standard Full-Time (Sun-Thu)",
        code: "WS-STD-40",
        description: "Official head office working hours",
        isActive: true,
        weeklyHours: 40,
        graceLateMinutes: 15,
        graceEarlyDepartureMinutes: 10,
        days: [
          {
            dayOfWeek: 0,
            isWorkingDay: true,
            startTime: "09:00:00",
            endTime: "17:00:00",
            breakMinutes: 60,
            expectedHours: 7,
          },
          {
            dayOfWeek: 1,
            isWorkingDay: true,
            startTime: "09:00:00",
            endTime: "17:00:00",
            breakMinutes: 60,
            expectedHours: 7,
          },
          {
            dayOfWeek: 2,
            isWorkingDay: true,
            startTime: "09:00:00",
            endTime: "17:00:00",
            breakMinutes: 60,
            expectedHours: 7,
          },
          {
            dayOfWeek: 3,
            isWorkingDay: true,
            startTime: "09:00:00",
            endTime: "17:00:00",
            breakMinutes: 60,
            expectedHours: 7,
          },
          {
            dayOfWeek: 4,
            isWorkingDay: true,
            startTime: "09:00:00",
            endTime: "17:00:00",
            breakMinutes: 60,
            expectedHours: 7,
          },
          {
            dayOfWeek: 5,
            isWorkingDay: false,
            startTime: null,
            endTime: null,
            breakMinutes: 0,
            expectedHours: 0,
          },
          {
            dayOfWeek: 6,
            isWorkingDay: false,
            startTime: null,
            endTime: null,
            breakMinutes: 0,
            expectedHours: 0,
          },
        ],
        createdAt: "2026-03-01T00:00:00Z",
        modifiedAt: null,
      });

      expect(schedule.id).toBe("ws-guid-1");
      expect(schedule.name).toBe("Standard Full-Time (Sun-Thu)");
      expect(schedule.code).toBe("WS-STD-40");
      expect(schedule.weeklyHours).toBe(40);
      expect(schedule.graceLateMinutes).toBe(15);
      expect(schedule.graceEarlyDepartureMinutes).toBe(10);
      expect(schedule.workingDaysCount).toBe(5);
      expect(schedule.days).toHaveLength(7);
      expect(schedule.isActive).toBe(true);
    });

    it("supports copyWith immutability updates", () => {
      const original = new WorkSchedule({
        id: "ws-guid-2",
        name: "Old Schedule",
        code: "WS-OLD",
        isActive: true,
        weeklyHours: 35,
        graceLateMinutes: 0,
        graceEarlyDepartureMinutes: 0,
        days: [],
      });

      const updated = original.copyWith({
        name: "New Schedule",
        weeklyHours: 37.5,
        isActive: false,
      });

      expect(updated.id).toBe("ws-guid-2");
      expect(updated.name).toBe("New Schedule");
      expect(updated.weeklyHours).toBe(37.5);
      expect(updated.isActive).toBe(false);
      expect(original.name).toBe("Old Schedule");
    });
  });

  describe("ShiftTemplate Entity Invariants", () => {
    it("correctly models daytime shift and formatted time span", () => {
      const shift = new ShiftTemplate({
        id: "shift-guid-1",
        name: "Morning Shift",
        code: "S-MORNING",
        startTime: "08:00:00",
        endTime: "16:00:00",
        isOvernight: false,
        breakMinutes: 30,
        durationHours: 7.5,
        graceLateMinutes: 15,
        graceEarlyDepartureMinutes: 15,
        isActive: true,
        colorHex: "#3b82f6",
        createdAt: "2026-03-01T00:00:00Z",
      });

      expect(shift.id).toBe("shift-guid-1");
      expect(shift.code).toBe("S-MORNING");
      expect(shift.startTime).toBe("08:00:00");
      expect(shift.endTime).toBe("16:00:00");
      expect(shift.isOvernight).toBe(false);
      expect(shift.durationHours).toBe(7.5);
      expect(shift.colorHex).toBe("#3b82f6");
      expect(shift.formattedTimeSpan).toBe("08:00 - 16:00");
    });

    it("correctly models overnight night shift with (+1) time span badge", () => {
      const nightShift = new ShiftTemplate({
        id: "shift-guid-2",
        name: "Night Shift",
        code: "S-NIGHT",
        startTime: "22:00:00",
        endTime: "06:00:00",
        isOvernight: true,
        breakMinutes: 60,
        durationHours: 7.0,
        graceLateMinutes: 10,
        graceEarlyDepartureMinutes: 10,
        isActive: true,
        colorHex: "#8b5cf6",
        createdAt: "2026-03-01T00:00:00Z",
      });

      expect(nightShift.isOvernight).toBe(true);
      expect(nightShift.formattedTimeSpan).toBe("22:00 - 06:00 (+1)");
    });
  });

  describe("WorkScheduleMapper & ShiftTemplateMapper Transformation", () => {
    it("round-trips WorkScheduleModel to WorkSchedule entity", () => {
      const rawJson = {
        id: "raw-ws-1",
        name: "Academy Coaches Rota",
        code: "WS-COACH",
        description: "Coaches evening schedule",
        isActive: true,
        weeklyHours: 30,
        graceLateMinutes: 20,
        graceEarlyDepartureMinutes: 15,
        days: [
          {
            dayOfWeek: 0,
            isWorkingDay: true,
            startTime: "14:00:00",
            endTime: "20:00:00",
            breakMinutes: 30,
            expectedHours: 5.5,
          },
        ],
        createdAt: "2026-03-01T10:00:00Z",
        modifiedAt: null,
      };

      const model = WorkScheduleModel.fromJson(rawJson);
      const entity = WorkScheduleMapper.toEntity(model);

      expect(entity.id).toBe("raw-ws-1");
      expect(entity.name).toBe("Academy Coaches Rota");
      expect(entity.code).toBe("WS-COACH");
      expect(entity.weeklyHours).toBe(30);
      expect(entity.workingDaysCount).toBe(1);
      expect(entity.days[0].expectedHours).toBe(5.5);
    });

    it("round-trips ShiftTemplateModel to ShiftTemplate entity", () => {
      const rawJson = {
        id: "raw-st-1",
        name: "Evening Rota",
        code: "S-EVENING",
        startTime: "16:00:00",
        endTime: "00:00:00",
        isOvernight: true,
        breakMinutes: 45,
        durationHours: 7.25,
        graceLateMinutes: 15,
        graceEarlyDepartureMinutes: 10,
        isActive: true,
        colorHex: "#f59e0b",
        createdAt: "2026-03-01T12:00:00Z",
        modifiedAt: null,
      };

      const model = ShiftTemplateModel.fromJson(rawJson);
      const entity = ShiftTemplateMapper.toEntity(model);

      expect(entity.id).toBe("raw-st-1");
      expect(entity.code).toBe("S-EVENING");
      expect(entity.isOvernight).toBe(true);
      expect(entity.durationHours).toBe(7.25);
      expect(entity.colorHex).toBe("#f59e0b");
    });
  });

  describe("Bilingual Locale Parity (EN / AR)", () => {
    it("ensures key structure parity for workSchedules (EN / AR)", () => {
      expect(Object.keys(schedulesEn.workSchedules.fields).sort()).toEqual(
        Object.keys(schedulesAr.workSchedules.fields).sort(),
      );
      expect(Object.keys(schedulesEn.workSchedules.daysOfWeek).sort()).toEqual(
        Object.keys(schedulesAr.workSchedules.daysOfWeek).sort(),
      );
      expect(Object.keys(schedulesEn.workSchedules.shortDaysOfWeek).sort()).toEqual(
        Object.keys(schedulesAr.workSchedules.shortDaysOfWeek).sort(),
      );
    });

    it("ensures key structure parity for shiftTemplates (EN / AR)", () => {
      expect(Object.keys(schedulesEn.shiftTemplates.fields).sort()).toEqual(
        Object.keys(schedulesAr.shiftTemplates.fields).sort(),
      );
      expect(schedulesAr.shiftTemplates.fields.name).toBeTruthy();
      expect(schedulesAr.shiftTemplates.fields.isOvernight).toBeTruthy();
      expect(schedulesAr.shiftTemplates.overnight).toBeTruthy();
    });
  });
});
