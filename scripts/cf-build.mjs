#!/usr/bin/env node
// Build and deploy commands for Cloudflare Workers Builds (Worker -> Settings -> Builds):
//
//   Build command:                     node scripts/cf-build.mjs <worker> build
//   Deploy command:                    node scripts/cf-build.mjs <worker> deploy
//   Non-production branch deploy:      node scripts/cf-build.mjs <worker> preview
//
// Both sites' Workers are connected to this repo, so each one also gets the other site's
// pushes. A branch belongs to the Worker named in its wrangler.jsonc; for any other Worker
// this does nothing and succeeds, instead of failing the build (and the pull request check).

import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const [worker, step] = process.argv.slice(2)
if (!worker || !['build', 'deploy', 'preview'].includes(step)) {
  console.error('Usage: node scripts/cf-build.mjs <worker> <build|deploy|preview>')
  process.exit(1)
}

const config = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8')
const name = config.match(/"name"\s*:\s*"([^"]+)"/)?.[1]
if (name !== worker) {
  console.log(`This branch is the "${ name }" site (wrangler.jsonc), not "${ worker }": skipping ${ step }.`)
  process.exit(0)
}

function run (command, args) {
  console.log(`> ${ command } ${ args.join(' ') }`)
  const { status } = spawnSync(command, args, { stdio: 'inherit' })
  if (status !== 0) process.exit(status ?? 1)
}

if (step === 'build') run('npm', ['run', 'build'])
if (step === 'deploy') run('npx', ['wrangler', 'deploy'])
if (step === 'preview') {
  // A stable preview link per branch: <branch>-<worker>.<subdomain>.workers.dev
  const branch = (process.env.WORKERS_CI_BRANCH ?? '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
  run('npx', ['wrangler', 'versions', 'upload', ...(branch ? ['--preview-alias', branch] : [])])
}
