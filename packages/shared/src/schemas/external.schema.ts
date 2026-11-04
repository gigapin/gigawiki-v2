import { z } from 'zod'

export const CreateApiKeySchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    projectIds: z
      .array(z.string().min(1))
      .min(1)
      .refine((ids) => new Set(ids).size === ids.length, 'Project IDs must be distinct'),
  })
  .strict()

export const ExternalPaginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})
