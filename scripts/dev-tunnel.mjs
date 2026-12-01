#!/usr/bin/env node
// `npm run dev`: starts the Astro dev server and a Cloudflare Tunnel to it, so work
// in progress on a remote (SSH) machine can be previewed from any browser or phone.
//
// - Quick tunnel (default): no account needed, random https://*.trycloudflare.com URL.
// - Named tunnel: set DEV_TUNNEL_TOKEN (from Cloudflare Zero Trust -> Networks -> Tunnels)
//   and DEV_TUNNEL_HOSTNAME (the public hostname, routed to http://127.0.0.1:4321 - not
//   localhost, which can resolve to IPv6 where the dev server is not listening).
//
// Extra arguments go to `astro dev` (e.g. `npm run dev -- --port 4400`).
// `npm run dev:local` starts the dev server without a tunnel.

import { spawn, spawnSync } from 'node:child_process'
import { Resolver } from 'node:dns/promises'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const ASTRO = fileURLToPath(new URL('../node_modules/.bin/astro', import.meta.url))
const { DEV_TUNNEL_TOKEN, DEV_TUNNEL_HOSTNAME } = process.env
const NAMED_TUNNEL_PORT = 4321
const TUNNEL_ATTEMPTS = 4
// The current tunnel URL, for scripts and agents to reuse a running tunnel (see CLAUDE.md).
const URL_FILE = join(ROOT, '.astro', 'dev-tunnel-url')
// This launcher's PID, per checkout (another worktree may run its own tunnel).
const PID_FILE = join(ROOT, '.astro', 'dev-tunnel.pid')

const children = []
const tempDirs = []
let shuttingDown = false

function shutdown (code = 0) {
  if (shuttingDown) return
  shuttingDown = true
  for (const child of children) if (child.exitCode === null) child.kill('SIGTERM')
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
  rmSync(URL_FILE, { force: true })
  rmSync(PID_FILE, { force: true })
  setTimeout(() => process.exit(code), 500)
}
process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))
mkdirSync(join(ROOT, '.astro'), { recursive: true })
writeFileSync(PID_FILE, `${ process.pid }\n`)

function banner (lines) {
  const width = Math.max(...lines.map(line => line.length)) + 4
  const bar = '─'.repeat(width)
  console.log(`\n┌${ bar }┐\n${ lines.map(line => `│  ${ line.padEnd(width - 4) }  │`).join('\n') }\n└${ bar }┘\n`)
}

// A new quick-tunnel hostname takes a few seconds to appear in DNS. Opening it before that
// makes the OS cache the failed lookup, so only print the URL once it resolves.
async function waitForDns (hostname, timeoutMs = 60000) {
  const resolver = new Resolver()
  resolver.setServers(['1.1.1.1', '1.0.0.1'])
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      if ((await resolver.resolve4(hostname)).length) return true
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  return false
}

async function announce (url, port, named) {
  if (!named && !(await waitForDns(new URL(url).hostname))) {
    console.warn(`[tunnel] ${ url } is not resolving yet; it may take another minute.`)
  }
  mkdirSync(join(ROOT, '.astro'), { recursive: true })
  writeFileSync(URL_FILE, `${ url }\n`)
  banner([
    `Tunnel: ${ url }`,
    `Local:  http://localhost:${ port }`,
    named ? 'Named tunnel (protect it with Cloudflare Access if needed).' : 'Anyone with the tunnel URL can see this preview.',
  ])
}

function hasCloudflared () {
  return spawnSync('cloudflared', ['--version'], { stdio: 'ignore' }).status === 0
}

function startTunnel (port, attempt = 1) {
  if (attempt === 1 && !hasCloudflared()) {
    banner([
      'cloudflared is not installed - running without a tunnel.',
      'Install: brew install cloudflared   (macOS)',
      '         https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/',
    ])
    return
  }

  const named = Boolean(DEV_TUNNEL_TOKEN)
  if (attempt === 1 && named && port !== NAMED_TUNNEL_PORT) {
    console.warn(`[tunnel] Dev server is on port ${ port }, but the named tunnel routes to ${ NAMED_TUNNEL_PORT }. Free that port and restart.`)
  }

  // An empty config file: otherwise cloudflared applies ~/.cloudflared/config.yml from other
  // projects, whose catch-all ingress rule (often `http_status:404`) answers every request.
  // 127.0.0.1, not localhost: the dev server listens on IPv4 only.
  const configDir = mkdtempSync(join(tmpdir(), 'pns-tunnel-'))
  tempDirs.push(configDir)
  const config = join(configDir, 'config.yml')
  writeFileSync(config, '{}\n')
  const args = named
    ? ['tunnel', '--config', config, '--no-autoupdate', 'run', '--token', DEV_TUNNEL_TOKEN]
    : ['tunnel', '--config', config, '--no-autoupdate', '--url', `http://127.0.0.1:${ port }`]
  const tunnel = spawn('cloudflared', args, { stdio: ['ignore', 'pipe', 'pipe'] })
  children.push(tunnel)

  let url = named ? `https://${ DEV_TUNNEL_HOSTNAME || '<your tunnel hostname>' }` : null
  let announced = false
  let lastError = ''
  const onOutput = chunk => {
    const text = chunk.toString()
    if (process.env.DEV_TUNNEL_DEBUG) process.stderr.write(`[cloudflared] ${ text }`)
    lastError = text.match(/(?:ERR|failed).*/)?.[0] ?? lastError
    url ||= text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)?.[0]
    if (announced || !url || !/Registered tunnel connection/.test(text)) return
    announced = true
    announce(url, port, named)
  }
  tunnel.stdout.on('data', onOutput)
  tunnel.stderr.on('data', onOutput)
  tunnel.on('exit', code => {
    if (shuttingDown) return
    const reason = lastError ? `: ${ lastError.trim() }` : ` (code ${ code })`
    // Creating a quick tunnel fails now and then on Cloudflare's side, and is rate limited
    // (status 429) after many starts in a short time; waiting a bit and retrying usually works.
    if (!announced && attempt < TUNNEL_ATTEMPTS) {
      const delay = 15 * attempt
      console.warn(`[tunnel] cloudflared failed${ reason }. Retrying in ${ delay } s (${ attempt + 1 }/${ TUNNEL_ATTEMPTS })...`)
      setTimeout(() => startTunnel(port, attempt + 1), delay * 1000)
      return
    }
    console.error(`[tunnel] cloudflared failed${ reason }. Dev server keeps running locally; set DEV_TUNNEL_DEBUG=1 for details.`)
  })
}

// Astro detaches the dev server into the background when an AI coding agent runs it;
// `--ignore-lock` keeps it in the foreground so this script controls its lifetime.
// (Astro rejects it together with --force or --background.)
const astroArgs = process.argv.slice(2)
const foreground = astroArgs.some(arg => arg === '--force' || arg === '--background') ? [] : ['--ignore-lock']

// Tells astro.config.mjs to accept the tunnel hostname.
const astro = spawn(ASTRO, ['dev', ...foreground, ...astroArgs], {
  cwd: ROOT,
  env: { ...process.env, DEV_TUNNEL: '1', FORCE_COLOR: process.env.FORCE_COLOR ?? '1' },
  stdio: ['inherit', 'pipe', 'inherit'],
})
children.push(astro)

let tunnelStarted = false
astro.stdout.on('data', chunk => {
  process.stdout.write(chunk)
  if (tunnelStarted) return
  // Astro picks another port if the default one is taken; tunnel to the one it reports.
  // eslint-disable-next-line no-control-regex
  const match = chunk.toString().replace(/\x1b\[[0-9;]*m/g, '').match(/localhost:(\d+)/)
  if (match) {
    tunnelStarted = true
    startTunnel(Number(match[1]))
  }
})
astro.on('exit', code => shutdown(code ?? 0))
