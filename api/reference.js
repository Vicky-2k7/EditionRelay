import { put, get, del } from '@vercel/blob'
import { randomUUID } from 'node:crypto'
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const valid=s=>typeof s==='string'&&/^[0-9a-f-]{36}$/.test(s)
 try{
  if(req.method==='POST'){
   if(!req.headers['content-type']?.startsWith('application/json')||req.headers['sec-fetch-site']==='cross-site')return res.status(403).end()
   const ref=req.body?.ref
   if(typeof ref!=='string'||!/^\d{1,6}$/.test(ref))return res.status(400).end()
   const id=randomUUID(),owner=randomUUID()
   await put('refs/'+id+'.json',JSON.stringify({ref,owner,date:Date.now()}),{access:'private',addRandomSuffix:false,contentType:'application/json'})
   return res.json({id,owner})
  }
  const id=req.query.id
  if(!valid(id))return res.status(400).end()
  const path='refs/'+id+'.json',record=await get(path,{access:'private',useCache:false})
  if(!record)return res.status(404).end()
  const {ref,date,owner}=await new Response(record.stream).json()
  if(req.method==='DELETE'){
   if(req.headers.authorization!=='Bearer '+owner)return res.status(403).end()
   await del(path);return res.json({removed:true})
  }
  if(req.method!=='GET')return res.status(405).end()
  return res.json({ref,date})
 }catch{return res.status(503).json({error:'Store unavailable'})}
}
