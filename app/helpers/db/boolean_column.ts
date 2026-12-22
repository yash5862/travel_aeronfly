/** SQLite stores booleans as 0/1 — normalize on read/write for Lucid models. */
export const BOOLEAN_COLUMN = {
  consume: (value: number | boolean | null | undefined) => {
    if (value === null || value === undefined) {
      return value as null | undefined
    }
    return Boolean(value)
  },
  prepare: (value: boolean | null | undefined) => {
    if (value === null || value === undefined) {
      return value as null | undefined
    }
    return Number(value)
  },
} as const
