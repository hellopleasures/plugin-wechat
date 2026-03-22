import { describe, expect, it } from "vitest";
import { wechatConfigSchema } from "../config-schema";

describe("wechatConfigSchema", () => {
  it("validates minimal single-account config", () => {
    const result = wechatConfigSchema.safeParse({
      apiKey: "wc_live_xxx",
      proxyUrl: "https://proxy.example.com",
    });
    expect(result.success).toBe(true);
  });

  it("applies defaults for missing fields", () => {
    const result = wechatConfigSchema.parse({
      apiKey: "wc_live_xxx",
      proxyUrl: "https://proxy.example.com",
    });
    expect(result.enabled).toBe(true);
    expect(result.webhookPort).toBe(18790);
    expect(result.deviceType).toBe("ipad");
    expect(result.features.images).toBe(true);
    expect(result.features.groups).toBe(true);
  });

  it("validates multi-account config", () => {
    const result = wechatConfigSchema.safeParse({
      accounts: {
        main: {
          apiKey: "wc_live_xxx",
          proxyUrl: "https://proxy.example.com",
        },
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects account missing apiKey", () => {
    const result = wechatConfigSchema.safeParse({
      accounts: {
        bad: {
          proxyUrl: "https://proxy.example.com",
        },
      },
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid proxyUrl", () => {
    const result = wechatConfigSchema.safeParse({
      apiKey: "wc_live_xxx",
      proxyUrl: "not-a-url",
    });
    expect(result.success).toBe(false);
  });

  it("accepts both device types", () => {
    for (const dt of ["ipad", "mac"]) {
      const result = wechatConfigSchema.safeParse({
        apiKey: "wc_live_xxx",
        proxyUrl: "https://proxy.example.com",
        deviceType: dt,
      });
      expect(result.success).toBe(true);
    }
  });

  it("rejects invalid device type", () => {
    const result = wechatConfigSchema.safeParse({
      apiKey: "wc_live_xxx",
      proxyUrl: "https://proxy.example.com",
      deviceType: "android",
    });
    expect(result.success).toBe(false);
  });

  it("accepts feature flag overrides", () => {
    const result = wechatConfigSchema.parse({
      apiKey: "wc_live_xxx",
      proxyUrl: "https://proxy.example.com",
      features: { images: false, groups: false },
    });
    expect(result.features.images).toBe(false);
    expect(result.features.groups).toBe(false);
  });
});
