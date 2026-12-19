/**
 * Tiny dev-only file server for testing KIE generation without Firebase Storage.
 * Run: node web/dev-upload-server.mjs
 * Then: ngrok http 3031
 * Then set VITE_NGROK_URL=https://xxxx.ngrok-free.app in web/.env.local
 */
import http from 'http'
import { randomBytes } from 'crypto'

const PORT = 3031
const store = new Map() // filename -> { buf, mime }

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-ext')

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return }

  // POST /upload  → store file, return { url } using the ngrok base passed in header
  if (req.method === 'POST' && req.url === '/upload') {
    const chunks = []
    req.on('data', c => chunks.push(c))
    req.on('end', () => {
      const ext = (req.headers['x-ext'] || 'jpg').replace(/[^a-z]/g, '')
      const id = randomBytes(10).toString('hex') + '.' + ext
      const mime = ext === 'png' ? 'image/png' : 'image/jpeg'
      store.set(id, { buf: Buffer.concat(chunks), mime })
      const ngrokBase = req.headers['x-ngrok-base'] || `http://localhost:${PORT}`
      const url = `${ngrokBase}/f/${id}`
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ url }))
    })
    return
  }

  // GET /f/:id  → serve stored file
  if (req.method === 'GET' && req.url?.startsWith('/f/')) {
    const id = req.url.slice(3)
    const entry = store.get(id)
    if (!entry) { res.writeHead(404); res.end('Not found'); return }
    res.writeHead(200, { 'Content-Type': entry.mime })
    res.end(entry.buf)
    return
  }

  res.writeHead(404); res.end()
})

server.listen(PORT, () => {
  console.log(`Dev upload server running → http://localhost:${PORT}`)
  console.log(`Now run:  ngrok http ${PORT}`)
  console.log(`Then set: VITE_NGROK_URL=https://xxxx.ngrok-free.app  in web/.env.local`)
})
