import { buildDossier } from './vendor/makefun-game.ts'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { serve } from './serve.ts'

const args=process.argv.slice(2)
const out=resolve(process.env.MAKEFUN_OUTPUT_DIR || (args.includes('--out')?args[args.indexOf('--out')+1]:'') || process.env.OUT_DIR || 'out')
await mkdir(out,{recursive:true})
const shots=JSON.parse(await readFile(new URL('./shots.json',import.meta.url),'utf8'))
const profile=await mkdtemp(join(tmpdir(),'cistern-'))
const executable=[
  process.env.CHROME_PATH,process.env.CHROMIUM_PATH,process.env.CHROME_BIN,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'
].find(path=>path && existsSync(path)) || 'chromium'
const server=serve(0)
await once(server,'listening')
const address=server.address()
if (!address || typeof address==='string') throw Error('Missing capture port')
const chrome=spawn(executable,['--headless=new','--disable-background-networking',
  '--remote-debugging-port=0','--user-data-dir='+profile,'--no-first-run',
  ...(process.getuid?.()===0?['--no-sandbox']:[]),'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']})
try {
  const endpoint=await new Promise<string>((accept,reject)=>{
    chrome.once('error',reject)
    chrome.once('exit',()=>reject(Error('Chrome closed')))
    chrome.stderr.on('data',chunk=>{
      const match=String(chunk).match(/DevTools listening on ws:\/\/([^/]+)/)
      if(match) accept('http://'+match[1])
    })
  })
  const targets=await (await fetch(endpoint+'/json/list')).json()
  const socket=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl)
  await once(socket,'open')
  let id=0
  const pending=new Map()
  socket.onmessage=e=>{
    const event=JSON.parse(String(e.data))
    pending.get(event.id)?.(event)
    pending.delete(event.id)
  }
  function call(method:string,params={}):Promise<any>{
    return new Promise((accept,reject)=>{
      pending.set(++id,r=>r.error?reject(Error(r.error.message)):accept(r.result))
      socket.send(JSON.stringify({method,params,id}))
    })
  }
  await call('Emulation.setDeviceMetricsOverride',{width:1024,height:640,deviceScaleFactor:1,mobile:false})
  const caps=[]
  for(const shot of shots){
    const url='http://127.0.0.1:'+address.port+'/'+shot.query
    await call('Page.navigate',{url})
    for(let i=0;i<150;i++){
      await new Promise(done=>setTimeout(done,40))
      const result=await call('Runtime.evaluate',{expression:'document.body?.dataset.ready && location.href'})
      if(result.result.value===url) break
      if(i===149) throw Error('Scene did not render '+shot.name)
    }
    const name=shot.name+'.jpg'
    for(let quality=94;quality>=34;quality-=5){
      const frame=await call('Page.captureScreenshot',{format:'jpeg',quality})
      const bytes=Buffer.from(frame.data,'base64')
      if(bytes.length>=240*1024) continue
ensureDirectory(join(out,'screenshots'),{recursive:true})
await writeFile(join(out,'screenshots',name),bytes)
      caps.push({...shot,file:name,filename:name,path:join(out,name),bytes,width:1024,height:640})
      break
    }
  }
  socket.close()
  if(caps.length!==4) throw Error('JPEG budget exceeded')
cpSync('./game',join(out,'game'),{recursive:true})
const dossier=buildDossier(out,{text_max_bytes:163840,screenshots:{max:4,max_bytes:262144},game_max_files:993,game_max_bytes:50331648,game_path_max_bytes:1000})
  if(!dossier?.length) throw Error('Empty dossier')
  await writeFile(join(out,'dossier.json'),dossier)
} finally {
  server.close()
  chrome.kill()
  await rm(profile,{recursive:true,force:true,maxRetries:5}).catch(()=>{})
}
import { cpSync, mkdirSync as ensureDirectory } from 'node:fs'
