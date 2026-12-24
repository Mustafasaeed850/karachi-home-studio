// Starts the whole app: the Python service, and the server with the page. Ctrl+C stops both.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const at = (...parts) => join(import.meta.dirname, ...parts)
const own = join(homedir(), 'karachi-home-env')
const python = process.env.HOME_STUDIO_PYTHON ?? [join(own, 'Scripts', 'python.exe'), join(own, 'bin', 'python')].find(existsSync) ?? 'python'

function npm(folder, ...command) {
  console.log(`npm ${command.join(' ')} in ${folder}`)
  if (spawnSync('npm', command, { cwd: at(folder), stdio: 'inherit', shell: true }).status) process.exit(1)
}
for (const folder of ['server', 'web']) if (!existsSync(at(folder, 'node_modules'))) npm(folder, 'install')
if (!existsSync(at('web', 'dist')) || process.argv.includes('--build')) npm('web', 'run', 'build')

const parts = [
  spawn(python, ['-m', 'uvicorn', 'main:app', '--port', '8020', '--no-access-log'], { cwd: at('api'), stdio: 'inherit' }),
  spawn(process.execPath, ['index.js'], { cwd: at('server'), stdio: 'inherit' })
]
let stopping = false
function stop(code) {
  if (stopping) return
  stopping = true
  parts.forEach((part) => part.kill())
  process.exitCode = code
}
for (const part of parts) {
  part.on('error', (error) => { console.error(error.message); stop(1) })
  part.on('exit', (code) => stop(code ?? 1)) // one is no use without the other
}
process.on('SIGINT', () => stop(0))
