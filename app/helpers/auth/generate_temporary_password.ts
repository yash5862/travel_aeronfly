import { randomInt } from 'node:crypto'

const LOWER = 'abcdefghjkmnpqrstuvwxyz'
const UPPER = 'ABCDEFGHJKMNPQRSTUVWXYZ'
const DIGITS = '23456789'
const SPECIAL = '!@#$%&*'
const ALL = LOWER + UPPER + DIGITS + SPECIAL

function pick(charset: string) {
  return charset[randomInt(0, charset.length)]!
}

function shuffle<T>(values: T[]) {
  for (let index = values.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(0, index + 1)
    ;[values[index], values[swapIndex]] = [values[swapIndex]!, values[index]!]
  }
}

/** Random login password with letters, digits, and a special character. */
export function generateTemporaryPassword(length = 12): string {
  const chars = [pick(LOWER), pick(UPPER), pick(DIGITS), pick(SPECIAL)]

  while (chars.length < length) {
    chars.push(pick(ALL))
  }

  shuffle(chars)
  return chars.join('')
}
