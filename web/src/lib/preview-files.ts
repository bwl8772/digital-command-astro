import { readdirSync } from 'node:fs'
import { join } from 'node:path'

/** Local export-mode previews only: select one file or every JSON file in a directory. */
export function previewFiles(file?: string, directory?: string): string[] {
  if (file && directory) throw new Error('Choose a preview file or a preview directory, not both.')
  if (file) return [file]
  if (!directory) return []
  return readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.json'))
    .map(entry => join(directory, entry.name))
    .sort()
}
