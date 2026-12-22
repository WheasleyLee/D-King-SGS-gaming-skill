import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const routes = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ...['app.js','advice.js','match.js','style.css'].map(file => ['/src/'+file, 'src/'+file])
])
createServer(async (req,res) => {
  const file = routes.get(req.url)
  if (!file) return res.writeHead(404).end()
  const type = file.endsWith('.js') ? 'text/javascript' :
    file.endsWith('.css') ? 'text/css' : 'text/html'
  try {
    const data = await readFile(new URL(file, import.meta.url))
    res.writeHead(200, {'Content-Type': type+'; charset=utf-8'}).end(data)
  } catch {
    res.writeHead(500).end()
  }
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'))
