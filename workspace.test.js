import handle from './api/workspace.js'
import assert from 'node:assert/strict'
const origin='https://editionrelay-vicky2k7.vercel.app'
async function request(body,site=origin,method='POST'){
 const res={code:200,status(n){this.code=n;return this},setHeader(){},json(value){this.value=value},end(){}}
 await handle({headers:{origin:site,'content-type':'application/json'},method,body},res)
 return res
}
assert.equal((await request({},'https://example.org')).code,403)
assert.equal((await request({},origin,'OPTIONS')).code,204)
assert.equal((await request({op:'draft',evidence:''})).code,400)
assert.equal((await request({op:'save',cipher:'bad'})).code,400)
assert.equal((await request({op:'remove'})).code,400)
process.env.AI_GATEWAY_API_KEY='fixture'
global.fetch=async()=>Response.json({choices:[{message:{content:'Draft fixture'}}]})
assert.equal((await request({op:'draft',evidence:'example'})).value.text,'Draft fixture')
global.fetch=async()=>new Response(null,{status:403})
assert.equal((await request({op:'draft',evidence:'example'})).code,502)
process.env.SUPABASE_URL='https://example.invalid'
process.env.SUPABASE_SERVICE_ROLE_KEY='fixture'
let row
global.fetch=async (url,opts)=>{
 if(opts.method==='POST')row=JSON.parse(opts.body)
 if(opts.method==='DELETE')row=null
 return Response.json(row?[row]:[])
}
const cipher='A'.repeat(60)
const key=(await request({op:'save',cipher})).value
assert.equal((await request({...key,op:'read'})).value.cipher,cipher)
assert.equal((await request({...key,op:'read',token:'0'.repeat(48)})).code,404)
assert.equal((await request({...key,op:'remove'})).value.removed,true)
assert.equal((await request({...key,op:'read'})).code,404)
console.log('Workspace tests passed with API fixtures')
