import { describe, it, expect, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { HubPersonalFeedService } from "../HubPersonalFeedService";
import { HOME_FEED_ENDPOINTS } from "../home-feed.endpoints";

describe("HubPersonalFeedService", () => {
  it("passes query params directly to IApiService.get without nested params wrapper", async () => {
    const apiGet = vi.fn().mockResolvedValue({ items: [], totalCount: 0, unreadCount: 0 });
    const mockApi = {
      get: apiGet,
      post: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    } as unknown as IApiService;

    const service = new HubPersonalFeedService(mockApi);
    await service.getNotifications();
    await service.getSignInActivity(10);

    expect(apiGet).toHaveBeenNthCalledWith(1, HOME_FEED_ENDPOINTS.NOTIFICATIONS, { pageSize: 5 });
    expect(apiGet).toHaveBeenNthCalledWith(2, HOME_FEED_ENDPOINTS.ACTIVITY, { pageSize: 10 });
  });
});
