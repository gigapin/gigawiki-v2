import { z } from 'zod'

export const ListImagesQuerySchema = z.object({
  scope: z.enum(['mine', 'all']).default('mine'),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
})

export const UpdateImageSchema = z.object({
  name: z.string().trim().min(1).max(200),
})

export const EditImageSchema = z.object({
  rotation: z.number().min(-360).max(360).default(0),
  flipH: z.boolean().default(false),
  flipV: z.boolean().default(false),
  crop: z
    .object({
      x: z.number().int().min(0),
      y: z.number().int().min(0),
      width: z.number().int().min(1),
      height: z.number().int().min(1),
    })
    .optional(),
  resize: z.object({ width: z.number().int().min(16).max(2000) }).optional(),
})

export type ListImagesQuery = z.infer<typeof ListImagesQuerySchema>
export type UpdateImageDto = z.infer<typeof UpdateImageSchema>
export type EditImageDto = z.infer<typeof EditImageSchema>
