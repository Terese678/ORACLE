// ------ api/backboard.js ---------------------------------------
// Vercel serverless function. The browser calls
// /api/backboard?path=<endpoint> and this file adds the secret key
// before forwarding to Backboard. The key only exists on the
// server, so visitors can never see it in their browser.
// ---------------------------------------------------------------

const BACKBOARD = 'https://app.backboard.io/api'

/* Only these Backboard endpoints can be reached through the proxy */
const ALLOWED_PATHS = ['threads/messages', 'tts']

/* Only these models can be requested */
const ALLOWED_MODELS = ['gpt-4o-mini', 'gpt-4o']

// The live website that is allowed to call this function
const LIVE_ORIGIN = 'https://oracle-six-snowy.vercel.app'

// This project's own preview builds, so a branch can be tested before merging.
// (Only deployments in the glamora-s-projects Vercel team can use these addresses.)
const isPreview = (o) => /^https:\/\/oracle-[a-z0-9-]+-glamora-s-projects\.vercel\.app$/.test(o)

export default async function handler(req, res) {
  // Block calls that come from other websites
  const origin = req.headers.origin
  if (origin && origin !== LIVE_ORIGIN && !isPreview(origin)) {
    return res.status(403).json({ error: 'Origin not allowed' })
  }

  // The app only ever sends POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'POST only' })
  }

  // /api/backboard?path=threads/messages gives "threads/messages"
  const path = String(req.query.path || '')
  if (!ALLOWED_PATHS.includes(path)) {
    return res.status(404).json({ error: 'Not found' })
  }

  const body = req.body || {}

  // Chat calls must name one of the allowed models
  if (path === 'threads/messages' && !ALLOWED_MODELS.includes(body.model_name)) {
    return res.status(400).json({ error: 'Model not allowed' })
  }

  // The key comes from a Vercel environment variable (no VITE_ prefix)
  const key = process.env.BACKBOARD_API_KEY
  if (!key) {
    return res.status(500).json({ error: 'Server key missing' })
  }

  try {
    // Forward the request to Backboard with the key added
    const upstream = await fetch(`${BACKBOARD}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': key },
      body: JSON.stringify(body)
    })

    // Send the reply back untouched (JSON for chat, audio for tts)
    const data = Buffer.from(await upstream.arrayBuffer())
    res.status(upstream.status)
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json')
    res.send(data)
  } catch {
    // Backboard did not answer
    res.status(502).json({ error: 'Backboard unreachable' })
  }
}