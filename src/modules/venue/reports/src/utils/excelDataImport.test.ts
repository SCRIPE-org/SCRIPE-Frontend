import { describe, it, expect } from "vitest";
import {
  parseDelimitedText,
  autoMapColumns,
  createImportRowIdempotencyKey,
  validateImportRows,
} from "./excelDataImport";

describe("excelDataImport", () => {
  it("keeps a customer import row key stable across retries and unique per row and batch", () => {
    const firstAttempt = createImportRowIdempotencyKey("batch-a", 4);
    const replayAttempt = createImportRowIdempotencyKey("batch-a", 4);

    expect(replayAttempt).toBe(firstAttempt);
    expect(createImportRowIdempotencyKey("batch-a", 5)).not.toBe(firstAttempt);
    expect(createImportRowIdempotencyKey("batch-b", 4)).not.toBe(firstAttempt);
  });

  it("parses CSV with quoted commas and headers correctly", () => {
    const csv = `Name,Type,Email,Phone\n"Al-Mansoor, Zaid",Person,zaid@test.com,+966500000001\n"Padel Club Pro",Organization,club@test.com,+966500000002`;
    const result = parseDelimitedText(csv);

    expect(result.headers).toEqual(["Name", "Type", "Email", "Phone"]);
    expect(result.rowCount).toBe(2);
    expect(result.rawRows[0][0]).toBe("Al-Mansoor, Zaid");
    expect(result.rawRows[0][1]).toBe("Person");
    expect(result.rawRows[1][0]).toBe("Padel Club Pro");
  });

  it("auto-maps headers fuzzy to target fields", () => {
    const headers = ["Customer Name", "Contact Email", "Mobile Number"];
    const mapping = autoMapColumns(headers, "customers");

    expect(mapping.name).toBe("Customer Name");
    expect(mapping.email).toBe("Contact Email");
  });

  it("validates rows, flags duplicates, missing required fields, and format warnings", () => {
    const csv = `Name,Type,Email\nValid User,Person,valid@user.com\n,Person,no-name@test.com\nExisting User,Person,existing@test.com\nDuplicate In File,Person,dup@test.com\nDuplicate In File,Person,dup2@test.com`;
    const parsed = parseDelimitedText(csv);
    const mapping = { name: "Name", type: "Type", email: "Email" };
    const existing = [{ id: "cust-1", name: "Existing User" }];

    const report = validateImportRows("customers", parsed, mapping, existing);

    expect(report.totalRows).toBe(5);
    expect(report.invalidCount).toBe(1); // row without name
    expect(report.duplicateCount).toBe(2); // Existing User and second Duplicate In File
    expect(report.validCount).toBe(2); // Valid User and first Duplicate In File
    expect(report.canCommit).toBe(true);
  });

  it("validates court import schema, duplicate courts, and capacity number parsing", () => {
    const csv = `Court Name,Sport,Players\nPadel Court 1,Padel,4\n,Tennis,2\nPadel Court 1,Padel,4\nExisting Court,Football,10\nNew Pitch,General,12`;
    const parsed = parseDelimitedText(csv);
    const mapping = autoMapColumns(parsed.headers, "courts");
    const existing = [{ id: "court-1", name: "Existing Court" }];

    const report = validateImportRows("courts", parsed, mapping, existing);

    expect(report.totalRows).toBe(5);
    expect(report.invalidCount).toBe(1); // Missing court name
    expect(report.duplicateCount).toBe(2); // In-file duplicate "Padel Court 1" and existing "Existing Court"
    expect(report.validCount).toBe(2); // First "Padel Court 1" and "New Pitch"
    expect(report.rows[0].data.capacity).toBe(4);
    expect(report.rows[4].data.capacity).toBe(12);
    expect(report.canCommit).toBe(true);
  });
});
