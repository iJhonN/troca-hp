import { z } from "zod";

export const albumUpdateItemSchema = z.object({
  figurinhaId: z
    .number()
    .int("ID da figurinha inválido.")
    .min(1, "Figurinha inválida.")
    .max(44, "Figurinha inválida."),
  quantidade: z
    .number()
    .int("Quantidade deve ser um número inteiro.")
    .min(0, "Quantidade mínima é 0.")
    .max(99, "Quantidade máxima é 99."),
});

export const albumUpdatePayloadSchema = z.union([
  albumUpdateItemSchema,
  z.object({
    items: z
      .array(albumUpdateItemSchema)
      .min(1, "Informe ao menos uma figurinha.")
      .max(44, "Máximo de 44 figurinhas por requisição."),
  }),
]);

export type AlbumUpdateItem = z.infer<typeof albumUpdateItemSchema>;
