import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

import { publicConfig, vendors } from './scripts/site.js'

const config = publicConfig(process.env, true)
const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ...['index.html', 'privacy.html', 'terms.html'].map(file => ['/' + file, [file, 'text/html']]),
  ...Object.entries(vendors).map(([name, path]) => ['/vendor/' + name, ['../node_modules/' + path, 'text/javascript']]),
  ['/style.css', ['style.css', 'text/css']],
  ...['app', 'audio', 'music', 'staff', 'staff-reading', 'account', 'progress', 'skills', 'units', 'mastery', 'performance', 'listen', 'recorder', 'lesson', 'lessons', 'home', 'home-art', 'search', 'reference'].map(name => ['/' + name + '.js', [name + '.js', 'text/javascript']])
])

const server = createServer(async (request, response) => {
  const path = request.url.split('?')[0]
  if (path === '/config.json' && ['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    response.end(request.method === 'HEAD' ? undefined : JSON.stringify(config))
    return
  }
  const asset = assets.get(path)
  if (!asset || !['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(404).end()
    return
  }
  try {
    const [file, mime] = asset
    const bytes = await readFile(new URL('./public/' + file, import.meta.url))
    response.writeHead(200, { 'Content-Type': mime + '; charset=utf-8', 'Cache-Control': 'no-store' })
    response.end(request.method === 'HEAD' ? undefined : bytes)
  } catch {
    response.writeHead(500).end('Unable to read lesson asset.')
  }
})
server.listen(4173, '127.0.0.1', () => console.log('Musicianship is ready at http://127.0.0.1:4173/'))
