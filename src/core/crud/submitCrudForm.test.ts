import { beforeEach, describe, expect, it, vi } from "vitest";
import { encodeCustomFieldName } from "./customFieldsExtension";
import { submitCrudCreate, submitCrudUpdate } from "./submitCrudForm";

const { saveValues } = vi.hoisted(() => ({ saveValues: vi.fn() }));
vi.mock(import("./customFieldsExtension"), async (original) => {
  const api = await original();
  return {
    ...api,
    getCustomFieldsExtension: () => ({
      saveValues,
      getFormFields: vi.fn(),
      getBulkColumnValues: vi.fn(),
      InlineAddTrigger: () => null,
    }),
  };
});

function setup() {
  const model = {
    createItem: vi.fn(async () => ({ id: "new" })),
    updateItem: vi.fn(async () => undefined),
    confirmCreateSuccess: vi.fn(),
    setIsCreateModalOpen: vi.fn(),
    confirmUpdateSuccess: vi.fn(),
    closeEditModal: vi.fn(),
  };
  const submission = {
    data: { name: "ملعب", [encodeCustomFieldName("region")]: "شرق", secret: "unavailable" },
    isRestricted: (name: string) => name === "secret",
    discovery: {
      hasSettled: true,
      isReady: true,
      error: null,
      refetch: vi.fn(async () => undefined),
    },
    entityTypeKey: "venue.facility",
  };
  return { model, submission };
}

beforeEach(() => saveValues.mockReset());

describe("CRUD form writes", () => {
  it("defers custom values to setup without forwarding UI flags or restricted data", async () => {
    const { model, submission } = setup();
    await submitCrudCreate(model, {
      ...submission,
      data: { ...submission.data, deferCustomFieldsToSetup: true },
    });
    expect(model.createItem).toHaveBeenCalledWith({ name: "ملعب" });
    expect(saveValues).not.toHaveBeenCalled();
    expect(submission.discovery.refetch).not.toHaveBeenCalled();
    expect(model.confirmCreateSuccess).toHaveBeenCalledOnce();
    expect(model.setIsCreateModalOpen).not.toHaveBeenCalled();
  });

  it("does not write during discovery failure", async () => {
    const { model, submission } = setup();
    await submitCrudCreate(model, {
      ...submission,
      discovery: { ...submission.discovery, error: new Error("offline") },
    });
    expect(model.createItem).not.toHaveBeenCalled();
    expect(model.confirmCreateSuccess).not.toHaveBeenCalled();
  });

  it("does not dismiss or confirm a host update until custom fields finish saving", async () => {
    const { model, submission } = setup();
    const closeHost = vi.fn();
    const pending = Promise.withResolvers<void>();
    saveValues.mockReturnValueOnce(pending.promise);
    const update = submitCrudUpdate(model, { ...submission, recordId: "existing", closeHost });
    await vi.waitFor(() =>
      expect(saveValues).toHaveBeenCalledWith("venue.facility", "existing", { region: "شرق" }),
    );
    expect(model.updateItem).toHaveBeenCalledWith("existing", { name: "ملعب" });
    expect(closeHost).not.toHaveBeenCalled();
    expect(model.confirmUpdateSuccess).not.toHaveBeenCalled();
    pending.resolve();
    await update;
    expect(submission.discovery.refetch).toHaveBeenCalledBefore(model.confirmUpdateSuccess);
    expect(model.confirmUpdateSuccess).toHaveBeenCalledBefore(closeHost);
    expect(model.closeEditModal).not.toHaveBeenCalled();
  });

  it("leaves the inspector open on a failed save", async () => {
    const { model, submission } = setup();
    const closeHost = vi.fn();
    saveValues.mockRejectedValueOnce(new Error("offline"));
    await expect(
      submitCrudUpdate(model, { ...submission, recordId: "existing", closeHost }),
    ).rejects.toThrow("offline");
    expect(closeHost).not.toHaveBeenCalled();
    expect(model.confirmUpdateSuccess).not.toHaveBeenCalled();
    expect(submission.discovery.refetch).not.toHaveBeenCalled();
  });

  it("uses fallback dismissal only for the appropriate surface", async () => {
    const { model, submission } = setup();
    const fallback = { ...model, confirmCreateSuccess: undefined, confirmUpdateSuccess: undefined };
    const closeHost = vi.fn();
    await submitCrudUpdate(fallback, { ...submission, recordId: "existing", closeHost });
    expect(closeHost).toHaveBeenCalledOnce();
    expect(model.closeEditModal).not.toHaveBeenCalled();
    await submitCrudUpdate(fallback, { ...submission, recordId: "existing" });
    expect(model.closeEditModal).toHaveBeenCalledOnce();
    await submitCrudCreate(fallback, submission);
    expect(model.setIsCreateModalOpen).toHaveBeenCalledWith(false);
  });
});
