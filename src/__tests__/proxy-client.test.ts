import { describe, expect, it, vi, beforeEach } from "vitest";
import { ProxyClient, LoginExpiredError } from "../proxy-client";
import type { ResolvedWechatAccount } from "../types";

const mockAccount: ResolvedWechatAccount = {
  id: "test",
  apiKey: "wc_live_test",
  proxyUrl: "https://proxy.example.com",
  deviceType: "ipad",
  webhookPort: 18790,
};

describe("ProxyClient", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("sends correct headers on requests", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      status: 200,
      json: () => Promise.resolve({ code: 1000, data: { valid: true, loginState: "logged_in" } }),
    });
    vi.stubGlobal("fetch", fetchSpy);

    const client = new ProxyClient(mockAccount);
    await client.getStatus();

    expect(fetchSpy).toHaveBeenCalledOnce();
    const [url, opts] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://proxy.example.com/api/status");
    expect(opts.headers["X-API-Key"]).toBe("wc_live_test");
    expect(opts.headers["X-Account-ID"]).toBe("test");
  });

  it("returns account status on success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      status: 200,
      json: () => Promise.resolve({
        code: 1000,
        data: { valid: true, wcId: "wxid_123", loginState: "logged_in", nickName: "Test" },
      }),
    }));

    const client = new ProxyClient(mockAccount);
    const status = await client.getStatus();

    expect(status.loginState).toBe("logged_in");
    expect(status.wcId).toBe("wxid_123");
  });

  it("returns waiting status on login needed", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      status: 200,
      json: () => Promise.resolve({ code: 1001 }),
    }));

    const client = new ProxyClient(mockAccount);
    const status = await client.getStatus();

    expect(status.loginState).toBe("waiting");
  });

  it("sendText succeeds on code 1000", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      status: 200,
      json: () => Promise.resolve({ code: 1000 }),
    }));

    const client = new ProxyClient(mockAccount);
    await expect(client.sendText("wxid_123", "hello")).resolves.toBeUndefined();
  });

  it("sendText throws LoginExpiredError on code 1001", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      status: 200,
      json: () => Promise.resolve({ code: 1001 }),
    }));

    const client = new ProxyClient(mockAccount);
    await expect(client.sendText("wxid_123", "hello")).rejects.toThrow(LoginExpiredError);
  });

  it("retries on 429 with backoff", async () => {
    let callCount = 0;
    vi.stubGlobal("fetch", vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount < 2) {
        return Promise.resolve({
          status: 429,
          headers: { get: () => null },
        });
      }
      return Promise.resolve({
        status: 200,
        json: () => Promise.resolve({ code: 1000, data: { valid: true, loginState: "logged_in" } }),
      });
    }));

    const client = new ProxyClient(mockAccount);
    const status = await client.getStatus();
    expect(status.loginState).toBe("logged_in");
    expect(callCount).toBe(2);
  });
});
