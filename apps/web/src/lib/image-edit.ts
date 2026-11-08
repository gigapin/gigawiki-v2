import type { Area } from 'react-easy-crop'

import type { ImageEdit } from '@/api/images'

// Normalise to (-180, 180] so the slider and the server agree on the angle.
export const normalise = (angle: number) => {
  const a = ((angle % 360) + 360) % 360
  return a > 180 ? a - 360 : a
}

export function buildEdit(state: {
  rotation: number
  flipH: boolean
  flipV: boolean
  area: Area | null
  width: string
  original: { width: number; height: number } | null
}): ImageEdit {
  const edit: ImageEdit = { rotation: state.rotation, flipH: state.flipH, flipV: state.flipV }
  const { area, original } = state
  const isWhole =
    area &&
    original &&
    state.rotation === 0 &&
    area.x === 0 &&
    area.y === 0 &&
    area.width === original.width &&
    area.height === original.height
  if (area && !isWhole) {
    edit.crop = {
      x: Math.max(0, Math.round(area.x)),
      y: Math.max(0, Math.round(area.y)),
      width: Math.round(area.width),
      height: Math.round(area.height),
    }
  }
  const width = Number(state.width)
  if (state.width && Number.isInteger(width) && width >= 16) edit.resize = { width }
  return edit
}
