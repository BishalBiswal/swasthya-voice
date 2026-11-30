import 'dotenv/config'
import express from 'express'
import multer from 'multer'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const app = express()
const port = Number(process.env.PORT || 3000)
const keyCandidate = process.env.SARVAM_API_KEY?.trim() || ''
const apiKey = /^(your_|replace_|paste_)/i.test(keyCandidate) ? '' : keyCandidate
const sttModel = process.env.SARVAM_STT_MODEL || 'saaras:v4'
const translationModel = process.env.SARVAM_TRANSLATE_MODEL || 'mayura:v1'
const maxAudioMb = Math.max(1, Number(process.env.MAX_AUDIO_MB || 15))
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const translationLanguages = new Set(['en-IN', 'od-IN', 'hi-IN', 'bn-IN', 'te-IN', 'ta-IN', 'gu-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'pa-IN'])

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxAudioMb * 1024 * 1024, files: 1 },
})

app.disable('x-powered-by')
app.set('trust proxy', 1)
app.use(express.json({ limit: '256kb' }))
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()')
  next()
})

const requests = new Map()
const rateLimitCleanup = setInterval(() => {
  const expiredBefore = Date.now() - 15 * 60 * 1000
  for (const [address, entry] of requests) if (entry.start < expiredBefore) requests.delete(address)
}, 5 * 60 * 1000)
rateLimitCleanup.unref?.()
function apiRateLimit(req, res, next) {
  const now = Date.now()
  const address = req.ip || req.socket.remoteAddress || 'unknown'
  const previous = requests.get(address)
  if (!previous || now - previous.start >= 15 * 60 * 1000) {
    requests.set(address, { start: now, count: 1 })
    return next()
  }
  if (previous.count >= 20) return res.status(429).json({ error: 'Too many voice requests. Please wait a few minutes and try again.' })
  previous.count += 1
  next()
}

async function readJson(response) {
  try { return await response.json() } catch { return {} }
}

function providerError(data, fallback) {
  return data?.error?.message || data?.message || data?.detail || fallback
}

async function translateText(text, sourceLanguage = 'auto', targetLanguage = 'en-IN') {
  if (text.length > 1000) throw new Error('Translation is limited to 1,000 characters per request.')
  const response = await fetch('https://api.sarvam.ai/translate', {
    method: 'POST',
    headers: { 'api-subscription-key': apiKey, 'content-type': 'application/json' },
    body: JSON.stringify({
      input: text,
      source_language_code: sourceLanguage || 'auto',
      target_language_code: targetLanguage,
      model: translationModel,
      mode: 'modern-colloquial',
    }),
  })
  const data = await readJson(response)
  if (!response.ok) throw new Error(providerError(data, `Translation service returned ${response.status}.`))
  return data.translated_text || ''
}

app.get('/api/health', (_req, res) => {
  res.json({
    provider: 'sarvam',
    keySet: Boolean(apiKey),
    speechModel: sttModel,
    translationModel,
    maxAudioSeconds: 25,
    maxAudioMb,
  })
})

app.post('/api/transcribe', apiRateLimit, (req, res, next) => {
  if (!apiKey) return res.status(503).json({ error: 'Sarvam API key not set. Add SARVAM_API_KEY to .env to enable voice transcription.' })
  upload.single('audio')(req, res, (error) => {
    if (error) {
      if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: `Audio is too large. Maximum size is ${maxAudioMb} MB.` })
      }
      return res.status(400).json({ error: 'Could not read the audio recording.' })
    }
    next()
  })
}, async (req, res) => {
  if (!req.file?.buffer?.length) return res.status(400).json({ error: 'No audio was recorded. Please try again.' })
  try {
    const form = new FormData()
    form.append('file', new Blob([req.file.buffer], { type: req.file.mimetype || 'audio/webm' }), req.file.originalname || 'patient-voice.webm')
    form.append('model', sttModel)
    form.append('mode', 'transcribe')

    const speechResponse = await fetch('https://api.sarvam.ai/speech-to-text', {
      method: 'POST',
      headers: { 'api-subscription-key': apiKey },
      body: form,
    })
    const speech = await readJson(speechResponse)
    if (!speechResponse.ok) return res.status(speechResponse.status === 402 ? 402 : 502).json({ error: providerError(speech, 'Speech recognition failed. Please retry or type a correction.') })

    const transcript = typeof speech.transcript === 'string' ? speech.transcript.trim() : ''
    if (!transcript) return res.status(422).json({ error: 'Speech was unclear. Please repeat in a quieter place or type the correction.' })

    const targetLanguage = req.body?.targetLanguage || 'en-IN'
    if (!translationLanguages.has(targetLanguage)) return res.status(400).json({ error: 'That translation language is not supported.' })

    let translation = ''
    let translationWarning = ''
    if (speech.language_code?.toLowerCase().startsWith(targetLanguage.split('-')[0].toLowerCase())) translation = transcript
    else {
      try { translation = await translateText(transcript, 'auto', targetLanguage) }
      catch { translationWarning = 'Translation is unavailable. The original words are kept; please do not infer a translation.' }
    }

    res.json({ transcript, languageCode: speech.language_code || null, targetLanguageCode: targetLanguage, translation, translationWarning })
  } catch {
    res.status(502).json({ error: 'Could not reach Sarvam. Check the internet connection and try again.' })
  }
})

app.post('/api/translate', apiRateLimit, async (req, res) => {
  if (!apiKey) return res.status(503).json({ error: 'Sarvam API key not set. Add SARVAM_API_KEY to .env to enable translation.' })
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : ''
  if (!text) return res.status(400).json({ error: 'Add patient-reported text to translate.' })
  if (text.length > 1000) return res.status(413).json({ error: 'Translation is limited to 1,000 characters per request.' })
  const targetLanguage = req.body?.targetLanguage || 'en-IN'
  if (!translationLanguages.has(targetLanguage)) return res.status(400).json({ error: 'That translation language is not supported.' })
  try {
    const translatedText = await translateText(text, 'auto', targetLanguage)
    res.json({ translatedText })
  } catch {
    res.status(502).json({ error: 'Translation could not be completed. The original text is unchanged.' })
  }
})

const distPath = path.join(__dirname, 'dist')
app.use(express.static(distPath))
app.get(/.*/, (_req, res) => res.sendFile(path.join(distPath, 'index.html')))

app.listen(port, '0.0.0.0', () => console.log(`Swasthya Voice listening on port ${port}. Sarvam key ${apiKey ? 'configured' : 'not set'}.`))
