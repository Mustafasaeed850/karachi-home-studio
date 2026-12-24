// Makes the training pictures: npm run pictures. The app must be running, because its rooms come from there.
import { appendFile, mkdir, writeFile } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { defineConfig } from 'vite'

const FOLDER = path.join(process.env.HOME_STUDIO_DATA ?? path.join(homedir(), 'karachi-home-data'), 'renders')

const saving = {
  name: 'saving',
  configureServer({ middlewares }) {
    middlewares.use('/save', async (req, res) => {
      const parts = []
      for await (const part of req) parts.push(part)
      await mkdir(FOLDER, { recursive: true })
      const shots = JSON.parse(Buffer.concat(parts))
      for (const { name, picture } of shots) await writeFile(path.join(FOLDER, `${name}.jpg`), picture, 'base64')
      await appendFile(path.join(FOLDER, 'shots.jsonl'), shots.map(({ name, about }) => `${JSON.stringify({ name, ...about })}\n`).join(''))
      res.end()
    })
    middlewares.use('/renders', (req, res) => { createReadStream(path.join(FOLDER, path.basename(req.url))).on('error', () => res.writeHead(404).end()).pipe(res) })
  },
}

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../node_modules/.vite-training',
  plugins: [saving],
  server: { port: 5192, strictPort: true, open: true, fs: { allow: ['..'] }, proxy: { '/api': process.env.HOME_STUDIO ?? 'http://127.0.0.1:5180' } },
})
