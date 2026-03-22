import { describe, expect, it, vi } from "vitest";
import { ReplyDispatcher } from "../reply-dispatcher";

function mockClient() {
  return {
    sendText: vi.fn().mockResolvedValue(undefined),
    sendImage: vi.fn().mockResolvedValue(undefined),
  } as unknown as import("../proxy-client").ProxyClient;
}

describe("ReplyDispatcher", () => {
  it("sends short text in a single call", async () => {
    const client = mockClient();
    const dispatcher = new ReplyDispatcher({ client });

    await dispatcher.sendText("wxid_123", "hello");

    expect(client.sendText).toHaveBeenCalledOnce();
    expect(client.sendText).toHaveBeenCalledWith("wxid_123", "hello");
  });

  it("chunks long messages at newlines", async () => {
    const client = mockClient();
    const dispatcher = new ReplyDispatcher({ client, chunkSize: 20 });

    const text = "first line here\nsecond line here too";
    await dispatcher.sendText("wxid_123", text);

    expect(client.sendText).toHaveBeenCalledTimes(2);
    expect(client.sendText).toHaveBeenNthCalledWith(1, "wxid_123", "first line here");
    expect(client.sendText).toHaveBeenNthCalledWith(2, "wxid_123", "second line here too");
  });

  it("hard-breaks when no natural break point", async () => {
    const client = mockClient();
    const dispatcher = new ReplyDispatcher({ client, chunkSize: 10 });

    const text = "abcdefghijklmnop";
    await dispatcher.sendText("wxid_123", text);

    expect(client.sendText).toHaveBeenCalledTimes(2);
  });

  it("sends images with optional caption", async () => {
    const client = mockClient();
    const dispatcher = new ReplyDispatcher({ client });

    await dispatcher.sendImage("wxid_123", "/path/to/image.jpg", "a caption");

    expect(client.sendImage).toHaveBeenCalledOnce();
    expect(client.sendImage).toHaveBeenCalledWith(
      "wxid_123",
      "/path/to/image.jpg",
      "a caption",
    );
  });

  it("propagates errors on send failure", async () => {
    const client = mockClient();
    (client.sendText as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("network error"),
    );

    const dispatcher = new ReplyDispatcher({ client });
    await expect(dispatcher.sendText("wxid_123", "hello")).rejects.toThrow(
      "network error",
    );
  });
});
