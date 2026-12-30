import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

let writeQueue: Promise<unknown> = Promise.resolve()

/**
 * Serializes local JSON store writes within the Node.js process and writes via
 * temp-file + atomic rename so concurrent saves cannot truncate or corrupt data.
 */
export function runSerializedWrite<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task)
  writeQueue = next.catch(() => undefined)
  return next
}

export async function atomicWriteJsonFile(
  filePath: string,
  data: unknown,
): Promise<void> {
  await runSerializedWrite(async () => {
    const dir = path.dirname(filePath)
    await fs.mkdir(dir, { recursive: true })
    const tmpPath = path.join(
      dir,
      `.${path.basename(filePath)}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`,
    )
    await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8')
    await fs.rename(tmpPath, filePath)
  })
}

export function isNotFoundError(err: unknown): boolean {
  return Boolean(
    err &&
      typeof err === 'object' &&
      'code' in err &&
      (err as { code?: string }).code === 'ENOENT',
  )
}
