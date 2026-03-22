import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { Bot } from "../bot";
import type { WechatMessageContext } from "../types";

function makeMessage(overrides: Partial<WechatMessageContext> = {}): WechatMessageContext {
  return {
    id: `msg-${Date.now()}-${Math.random()}`,
    type: "text",
    sender: "wxid_sender",
    recipient: "wxid_bot",
    content: "hello",
    timestamp: Date.now(),
    raw: {},
    ...overrides,
  };
}

describe("Bot", () => {
  let received: WechatMessageContext[];
  let bot: Bot;

  beforeEach(() => {
    received = [];
    bot = new Bot({
      onMessage: (msg) => received.push(msg),
    });
  });

  afterEach(() => {
    bot.stop();
  });

  it("forwards text messages", () => {
    const msg = makeMessage();
    bot.handleIncoming(msg);
    expect(received).toHaveLength(1);
    expect(received[0].content).toBe("hello");
  });

  it("deduplicates by message ID", () => {
    const msg = makeMessage({ id: "dup-1" });
    bot.handleIncoming(msg);
    bot.handleIncoming(msg);
    bot.handleIncoming(msg);
    expect(received).toHaveLength(1);
  });

  it("skips unknown message types", () => {
    const msg = makeMessage({ type: "unknown" });
    bot.handleIncoming(msg);
    expect(received).toHaveLength(0);
  });

  it("skips group messages when groups disabled", () => {
    bot.stop();
    bot = new Bot({
      onMessage: (msg) => received.push(msg),
      featuresGroups: false,
    });

    const msg = makeMessage({
      group: { subject: "test group" },
      threadId: "room@chatroom",
    });
    bot.handleIncoming(msg);
    expect(received).toHaveLength(0);
  });

  it("allows group messages when groups enabled", () => {
    const msg = makeMessage({
      group: { subject: "test group" },
      threadId: "room@chatroom",
    });
    bot.handleIncoming(msg);
    expect(received).toHaveLength(1);
  });

  it("skips image messages when images disabled", () => {
    bot.stop();
    bot = new Bot({
      onMessage: (msg) => received.push(msg),
      featuresImages: false,
    });

    const msg = makeMessage({ type: "image" });
    bot.handleIncoming(msg);
    expect(received).toHaveLength(0);
  });
});
