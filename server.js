import {config, analyze} from './model.js'
const settings=config(process.env)
const host='127.0.0.1:4173'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const routes = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ...['app.js','advice.js','match.js','heroes.js','tracker.js','style.css'].map(file => ['/src/'+file, 'src/'+file])
])
createServer(async (req,res) => {
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'")
  if(req.headers.host!==host) return res.writeHead(403).end()
  function json(status,data){
    res.writeHead(status,{'Content-Type':'application/json'}).end(JSON.stringify(data))
  }
  if(req.url==='/config') return json(200,{url:settings.url,model:settings.model,ready:!!(settings.model&&settings.key)})
  if(req.url==='/analyze'){
    if(req.method!=='POST'||req.headers.origin!=='http://'+host||
       req.headers['content-type']!=='application/json') return res.writeHead(403).end()
    if(!settings.model||!settings.key) return json(400,{error:'请先配置 SGS_MODEL 和 SGS_API_KEY 并重启服务'})
    try{
      let size=0
      const chunks=[]
      for await(const chunk of req){
        size+=chunk.length
        if(size>6000000) return json(413,{error:'截图过大，请先裁剪'})
        chunks.push(chunk)
      }
      return json(200,await analyze(JSON.parse(Buffer.concat(chunks).toString()),settings))
    }catch(e){
      const status=/^HTTP [0-9]{3}$/.test(e.message)?e.message:''
      return json(502,{error:'分析失败 '+status+'，请检查网络、密钥、视觉模型和 JSON 输出。仍可手动填写。'})
    }
  }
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
