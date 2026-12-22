export const jsonColumn = {
  consume: (value: unknown) => {
    if (value === null || value === undefined || value === '') {
      return null
    }
    return typeof value === 'string' ? JSON.parse(value) : value
  },
  prepare: (value: unknown) => {
    if (value === null || value === undefined) {
      return null
    }
    return typeof value === 'object' ? JSON.stringify(value) : value
  },
}
