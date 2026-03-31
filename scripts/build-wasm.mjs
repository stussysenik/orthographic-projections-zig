import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'

const root = process.cwd()
const inputPath = path.join(root, 'zig', 'projection_kernel.zig')
const outputDirectory = path.join(root, 'public', 'wasm')
const outputPath = path.join(outputDirectory, 'projection_kernel.wasm')

await mkdir(outputDirectory, { recursive: true })

const args = [
  'build-exe',
  inputPath,
  '-target',
  'wasm32-freestanding',
  '-rdynamic',
  '-fno-entry',
  '-O',
  'ReleaseSmall',
  `-femit-bin=${outputPath}`,
]

await new Promise((resolve, reject) => {
  const child = spawn('zig', args, { stdio: 'inherit' })
  child.on('error', reject)
  child.on('exit', (code) => {
    if (code === 0) {
      resolve(undefined)
      return
    }

    reject(new Error(`zig exited with code ${code ?? 1}`))
  })
})
