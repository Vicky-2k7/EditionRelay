import {get,del} from '@vercel/blob'
import {randomUUID,randomBytes,createHash} from 'node:crypto'
const apps=['GaugeRecall', 'SeatProof', 'CiteTriage', 'LifeBridge', 'LotLens', 'EditionRelay', 'TraceCaption', 'LiftLink', 'LabEquity']
const origins=new Map(apps.map(n=>['https://'+n.toLowerCase()+'-vicky2k7.vercel.app',n]))
const hash=x=>createHash('sha256').update(x).digest('hex')
const quotas=new Map()
export default async function handler(req,res){
 const origin=req.headers.origin,app=origins.get(origin)
 res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Origin')
 if(!app)return res.status(403).end()
 res.setHeader('Access-Control-Allow-Origin',origin)
 res.setHeader('Access-Control-Allow-Headers','Content-Type')
 res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
 if(req.method==='OPTIONS')return res.status(204).end()
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return res.status(405).end()
 const {op,id,token,cipher}=req.body||{}
 const now=Date.now()
 if(op==='save'){
  const k=hash([app,op,req.headers['x-real-ip']||'guest'].join('|'))
  for(const [key,v] of quotas)if(v.until<now)quotas.delete(key)
  const v=quotas.get(k)||{until:now+60000,count:0}
  quotas.set(k,v);if(++v.count>6)return res.status(429).end()
 }
 try{
  if(op==='save'){
   if(typeof cipher!=='string'||cipher.length<38||cipher.length>180000||!/^[A-Za-z0-9_-]+$/.test(cipher))return res.status(400).end()
   const id=randomUUID(),token=randomBytes(24).toString('hex')
   const payload={cipher,hash:hash(token)}
   await sql('POST',app,id,token,payload)
   return res.json({id:'pg-'+id,token})
  }
  if(!['read','remove'].includes(op)||typeof id!=='string'||!/^(?:pg-)?[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)||typeof token!=='string'||!/^[a-f0-9]{48}$/.test(token))return res.status(400).end()
  const path='vault/'+app+'/'+id+'.json',db=id.startsWith('pg-')
  let data
  if(db)data=await sql('GET',app,id.slice(3),token)
  else{const f=await get(path,{access:'private',useCache:false});if(f)data=await new Response(f.stream).json()}
  if(!data||data.hash!==hash(token))return res.status(404).end()
  if(op==='read')return res.json({cipher:data.cipher})
  if(db)await sql('DELETE',app,id.slice(3),token);else await del(path)
  return res.json({removed:true})
 }catch{return res.status(503).json({error:'Service unavailable'})}
}
async function sql(method,app,id,token,payload){
 const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:apikey,SNAPSHOT_ACCESS:secret}=process.env
 if(!url||!apikey||!secret)throw Error()
 const r=await fetch(url+'/rest/v1/review_snapshots'+(payload?'':'?app=eq.'+app+'&id=eq.'+id),{method,redirect:'error',signal:AbortSignal.timeout(9000),headers:{apikey,'x-workspace-key':secret,'x-snapshot-token':token,'Content-Type':'application/json'},body:payload?JSON.stringify({id,app,...payload}):undefined})
 if(!r.ok)throw Error()
 if(method==='GET')return (await r.json())[0]
}
