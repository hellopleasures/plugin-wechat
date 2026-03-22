import { z } from "zod";

const deviceTypeSchema = z.enum(["ipad", "mac"]).default("ipad");

const accountSchema = z.object({
  enabled: z.boolean().default(true),
  name: z.string().optional(),
  apiKey: z.string().min(1),
  proxyUrl: z.string().url(),
  deviceType: deviceTypeSchema,
  webhookPort: z.number().int().min(1).max(65535).optional(),
  webhookUrl: z.string().url().optional(),
  wcId: z.string().optional(),
  nickName: z.string().optional(),
});

const featuresSchema = z.object({
  images: z.boolean().default(true),
  groups: z.boolean().default(true),
});

export const wechatConfigSchema = z.object({
  enabled: z.boolean().default(true),
  apiKey: z.string().optional(),
  proxyUrl: z.string().url().optional(),
  webhookPort: z.number().int().min(1).max(65535).default(18790),
  deviceType: deviceTypeSchema,
  accounts: z.record(z.string(), accountSchema).optional(),
  features: featuresSchema.default({ images: true, groups: true }),
});

export type ValidatedWechatConfig = z.infer<typeof wechatConfigSchema>;
export type ValidatedAccountConfig = z.infer<typeof accountSchema>;
