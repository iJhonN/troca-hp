import { z } from "zod";
import { normalizeTikTokHandle, TIKTOK_HANDLE_REGEX } from "@/lib/security/tiktok";

export const authPayloadSchema = z.object({
  handle: z
    .string()
    .transform((val) => normalizeTikTokHandle(val))
    .refine((val) => TIKTOK_HANDLE_REGEX.test(val), {
      message:
        "Use um @ do TikTok válido (2 a 24 caracteres: letras, números, ponto ou underline).",
    }),
  password: z
    .string()
    .min(8, "A senha deve ter pelo menos 8 caracteres.")
    .max(72, "A senha deve ter no máximo 72 caracteres."),
  turnstileToken: z.string().optional().default(""),
  website: z.string().optional().default(""),
});

export type AuthPayload = z.infer<typeof authPayloadSchema>;
