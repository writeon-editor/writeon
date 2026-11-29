// Dev-only upload endpoint for the examples: POST /api/upload (multipart, field "file")
// stores the image in memory and answers { url }; GET /uploads/<name> serves it.
// A real backend must check the file's actual content, not only its declared type.
const ACCEPT = new Map([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/gif', 'gif'],
  ['image/webp', 'webp'],
])
const MAX_SIZE = 10 * 1024 * 1024

/** @returns {import('vite').Plugin} */
export function uploadServer() {
  /** @type {Map<string, { type: string, data: Buffer }>} */
  const files = new Map()
  let counter = 0
  return {
    name: 'example-upload-server',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.method === 'POST' && req.url === '/api/upload') {
          const chunks = []
          let size = 0
          for await (const chunk of req) {
            size += chunk.length
            if (size > MAX_SIZE + 64 * 1024) {
              res.statusCode = 413
              res.end('{"error":"too large"}')
              return
            }
            chunks.push(chunk)
          }
          const form = await new Response(Buffer.concat(chunks), {
            headers: { 'content-type': req.headers['content-type'] ?? '' },
          }).formData()
          const file = form.get('file')
          const ext = file && typeof file !== 'string' ? ACCEPT.get(file.type) : undefined
          if (!file || typeof file === 'string' || !ext || file.size > MAX_SIZE) {
            res.statusCode = 400
            res.end('{"error":"not an accepted image"}')
            return
          }
          const name = `${++counter}.${ext}`
          files.set(name, { type: file.type, data: Buffer.from(await file.arrayBuffer()) })
          // Slow enough to see the progress placeholder.
          await new Promise((resolve) => setTimeout(resolve, 600))
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ url: `/uploads/${name}` }))
          return
        }
        const match = req.method === 'GET' && /^\/uploads\/([\w.]+)$/.exec(req.url ?? '')
        const stored = match ? files.get(match[1]) : undefined
        if (stored) {
          res.setHeader('content-type', stored.type)
          res.setHeader('x-content-type-options', 'nosniff')
          res.end(stored.data)
          return
        }
        next()
      })
    },
  }
}
