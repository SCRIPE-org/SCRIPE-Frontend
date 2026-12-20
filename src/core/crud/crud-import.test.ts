import { describe, expect, it } from "vitest";
import { crudImportRows } from "./crud-import";

const columns = [
  { key: "name", label: "الاسم" },
  { key: "note", label: "Notes" },
  { key: "id", label: "Record ID" },
];

describe("CRUD CSV import", () => {
  it("resolves Arabic labels and case-insensitive English headers in file order", () => {
    expect([
      ...crudImportRows('الاسم,NOTES\r\n"أحمد, علي","a ""quote"""\r\n\nSara,ok', columns),
    ]).toEqual([
      { name: "أحمد, علي", note: 'a "quote"' },
      { name: "Sara", note: "ok" },
    ]);
  });

  it("retains extra named fields, trims values and fills missing cells", () => {
    expect([...crudImportRows("NAME,extra,Notes\n Alice , x ", columns)]).toEqual([
      { name: "Alice", extra: "x", note: "" },
    ]);
  });

  it("excludes identifiers and reserved keys even after label mapping", () => {
    const [row] = crudImportRows(
      "Record ID,id,__proto__,prototype,constructor,Alias,name\n1,2,3,4,5,6,A",
      [...columns, { key: "constructor", label: "Alias" }],
    );
    expect(Object.keys(row)).toEqual(["name"]);
    expect(row.name).toBe("A");
  });

  it("preserves first column match and last duplicate value", () => {
    const fields = [...columns, { key: "notes", label: "Other" }];
    expect([...crudImportRows("notes,NOTE\nfirst,last", fields)]).toEqual([{ note: "last" }]);
  });

  it.each(["", "name", "name\n \n"])("ignores files without records", (text) => {
    expect([...crudImportRows(text, columns)]).toEqual([]);
  });
});
