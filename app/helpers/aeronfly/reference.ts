import { randomBytes } from 'node:crypto'

export function newClientReferenceId(prefix: string): string {
  return `${prefix}${Date.now()}${randomBytes(3).toString('hex')}`.slice(0, 32)
}
