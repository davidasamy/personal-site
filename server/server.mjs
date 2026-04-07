import { createReadStream, existsSync, readFileSync } from 'node:fs'
import { access } from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(__dirname, '..')
const distDir = path.join(projectRoot, 'dist')

function loadEnvFile() {
  const envPath = path.join(projectRoot, '.env')

  if (!existsSync(envPath)) {
    return
  }

  const contents = readFileSync(envPath, 'utf8')

  for (const rawLine of contents.split('\n')) {
    const line = rawLine.trim()

    if (!line || line.startsWith('#')) {
      continue
    }

    const separatorIndex = line.indexOf('=')
    if (separatorIndex === -1) {
      continue
    }

    const key = line.slice(0, separatorIndex).trim()
    const value = line.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, '')

    if (!(key in process.env)) {
      process.env[key] = value
    }
  }
}

loadEnvFile()

const port = Number(process.env.PORT || 3000)
const isDev = process.env.NODE_ENV !== 'production'

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
}

function json(response, statusCode, payload) {
  response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' })
  response.end(JSON.stringify(payload))
}

function getClientIp(request) {
  const forwarded = request.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim()
  }

  return request.socket.remoteAddress || 'unknown'
}

async function readJsonBody(request) {
  const chunks = []

  for await (const chunk of request) {
    chunks.push(chunk)
  }

  const body = Buffer.concat(chunks).toString('utf8')
  return JSON.parse(body)
}

function buildDiscordPayload(report, request) {
  const username = process.env.DISCORD_REPORT_USERNAME || 'Website Visitor Bot'
  const userAgent = request.headers['user-agent'] || 'unknown'
  const forwardedHost = request.headers['x-forwarded-host']
  const host = typeof forwardedHost === 'string' ? forwardedHost : request.headers.host || 'unknown'
  const protocol = request.headers['x-forwarded-proto'] || 'http'
  const siteUrl = `${protocol}://${host}${report.path || '/'}`

  return {
    username,
    embeds: [
      {
        title: 'New site visitor',
        color: 0x111111,
        url: siteUrl,
        timestamp: report.occurredAt,
        fields: [
          { name: 'Path', value: report.path || '/', inline: true },
          { name: 'Language', value: report.language || 'unknown', inline: true },
          { name: 'Timezone', value: report.timeZone || 'unknown', inline: true },
          { name: 'Referrer', value: report.referrer || 'Direct visit', inline: false },
          {
            name: 'Viewport',
            value: `${report.viewport?.width || 0} x ${report.viewport?.height || 0}`,
            inline: true,
          },
          {
            name: 'Screen',
            value: `${report.screen?.width || 0} x ${report.screen?.height || 0}`,
            inline: true,
          },
          { name: 'IP', value: getClientIp(request), inline: true },
          { name: 'User Agent', value: String(userAgent).slice(0, 1024), inline: false },
          { name: 'Visit ID', value: report.visitId || 'unknown', inline: false },
        ],
      },
    ],
  }
}

async function handleVisitorReport(request, response) {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL

  if (!webhookUrl) {
    console.warn('Visitor reporting skipped: DISCORD_WEBHOOK_URL is not configured.')
    json(response, 503, { error: 'DISCORD_WEBHOOK_URL is not configured.' })
    return
  }

  try {
    const report = await readJsonBody(request)
    const discordResponse = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(buildDiscordPayload(report, request)),
    })

    if (!discordResponse.ok) {
      const errorText = await discordResponse.text()
      console.error('Discord webhook request failed.', discordResponse.status, errorText)
      json(response, 502, { error: 'Discord webhook request failed.' })
      return
    }

    json(response, 202, { ok: true })
  } catch (error) {
    console.error('Visitor reporting failed.', error)
    json(response, 400, { error: 'Invalid visitor report payload.' })
  }
}

async function serveStaticFile(response, filePath) {
  const extension = path.extname(filePath)
  const contentType = mimeTypes[extension] || 'application/octet-stream'

  response.writeHead(200, { 'Content-Type': contentType })
  createReadStream(filePath).pipe(response)
}

async function resolveStaticPath(requestPath) {
  const normalizedPath = requestPath === '/' ? '/index.html' : requestPath
  const assetPath = path.normalize(path.join(distDir, normalizedPath))

  if (!assetPath.startsWith(distDir)) {
    return null
  }

  try {
    await access(assetPath)
    return assetPath
  } catch {
    return path.join(distDir, 'index.html')
  }
}

async function createRequestHandler() {
  if (isDev) {
    const { createServer } = await import('vite')
    const vite = await createServer({
      server: {
        middlewareMode: true,
      },
      appType: 'spa',
    })

    return async (request, response) => {
      if (!request.url) {
        json(response, 400, { error: 'Missing request URL.' })
        return
      }

      if (request.method === 'POST' && request.url === '/api/visitor-report') {
        await handleVisitorReport(request, response)
        return
      }

      vite.middlewares(request, response, (error) => {
        if (error) {
          vite.ssrFixStacktrace(error)
          console.error(error)
          json(response, 500, { error: 'Vite middleware failed.' })
        }
      })
    }
  }

  return async (request, response) => {
    if (!request.url) {
      json(response, 400, { error: 'Missing request URL.' })
      return
    }

    if (request.method === 'POST' && request.url === '/api/visitor-report') {
      await handleVisitorReport(request, response)
      return
    }

    const requestPath = new URL(request.url, `http://${request.headers.host || 'localhost'}`).pathname
    const filePath = await resolveStaticPath(requestPath)

    if (!filePath) {
      json(response, 404, { error: 'Not found.' })
      return
    }

    await serveStaticFile(response, filePath)
  }
}

const handler = await createRequestHandler()

http
  .createServer((request, response) => {
    void handler(request, response)
  })
  .listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`)
    if (!process.env.DISCORD_WEBHOOK_URL) {
      console.log('Set DISCORD_WEBHOOK_URL in .env to enable Discord visitor reports.')
    }
  })
