#!/usr/bin/env node
/**
 * Audit CSS under inertia/css: line counts and hardcoded light-theme hex usage.
 * Run: node scripts/css-audit.mjs [--max=500] [--fix-hint]
 */
import { readdir, readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'

const ROOT = new URL('../inertia/css', import.meta.url).pathname
const maxLines = Number(process.argv.find((a) => a.startsWith('--max='))?.split('=')[1] ?? 500)

const LIGHT_HEX = /#(?:fff(?:fff)?|f8fafc|f1f5f9|e2e8f0|f9fafb)\b/gi
const SKIP_DIRS = new Set(['node_modules'])

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) files.push(...(await walk(path)))
    } else if (entry.name.endsWith('.css')) {
      files.push(path)
    }
  }
  return files
}

const files = await walk(ROOT)
const rows = []

for (const file of files) {
  const text = await readFile(file, 'utf8')
  const lines = text.split('\n').length
  const hexMatches = text.match(LIGHT_HEX) ?? []
  rows.push({
    path: relative(ROOT, file),
    lines,
    hex: hexMatches.length,
  })
}

rows.sort((a, b) => b.lines - a.lines)

console.log(`CSS audit — root: inertia/css (max recommended: ${maxLines} lines/file)\n`)

const oversized = rows.filter((r) => r.lines > maxLines)
if (oversized.length) {
  console.log(`Files over ${maxLines} lines (${oversized.length}):`)
  for (const r of oversized) {
    const hexNote = r.hex ? `, ${r.hex} light hex` : ''
    console.log(`  ${String(r.lines).padStart(5)}  ${r.path}${hexNote}`)
  }
  console.log('')
} else {
  console.log(`No files exceed ${maxLines} lines.\n`)
}

const hexHeavy = rows.filter((r) => r.hex >= 8).sort((a, b) => b.hex - a.hex)
if (hexHeavy.length) {
  console.log('Dark-mode risk — files with 8+ hardcoded light surfaces:')
  for (const r of hexHeavy.slice(0, 25)) {
    console.log(`  ${String(r.hex).padStart(4)} hex  ${r.lines} lines  ${r.path}`)
  }
  console.log('')
}

console.log(`Total: ${rows.length} CSS files, ${rows.reduce((s, r) => s + r.lines, 0)} lines`)
