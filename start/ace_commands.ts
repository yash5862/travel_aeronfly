import { FsLoader } from '@adonisjs/core/ace'
import { fileURLToPath } from 'node:url'
import type { CommandMetaData } from '@adonisjs/ace/types'

const loader = new FsLoader(fileURLToPath(new URL('../commands', import.meta.url)))

export async function getMetaData(): Promise<CommandMetaData[]> {
  return loader.getMetaData()
}

export async function getCommand(metaData: CommandMetaData) {
  return loader.getCommand(metaData)
}
