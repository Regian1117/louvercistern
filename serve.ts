import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

export function serve(port:number) {
  const root = resolve(import.meta.dirname,'game')
  const types = {html:'text/html',js:'text/javascript',css:'text/css'}
  const server = createServer(async (req,res)=>{
    try {
      const path = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname)
      const file = resolve(root,'.'+(path==='/'?'/index.html':path))
      if (!file.startsWith(root+sep)) throw Error()
      const bytes = await readFile(file)
      res.writeHead(200,{'Content-Type':types[file.split('.').pop()!] || 'application/octet-stream'})
      res.end(bytes)
    } catch { res.writeHead(404).end() }
  })
  return server.listen(port,'127.0.0.1')
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const args=process.argv.slice(2)
  serve(Number(args[args.indexOf('--port')+1] || process.env.PORT || 8080))
}
