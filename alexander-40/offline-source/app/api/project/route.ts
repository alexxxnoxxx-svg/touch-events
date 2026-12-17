import {env} from 'cloudflare:workers'
import {schema} from '../../types'
export const dynamic = 'force-dynamic'
const headers = {'Cache-Control':'private, no-store', 'Content-Type':'application/json'}
export async function GET(){
  const row=await env.DB!.prepare('SELECT version, data FROM workspace WHERE id = 1').first<{version:number,data:string}>()
  return new Response(row?'{"version":'+row.version+',"project":'+row.data+'}':'{"version":0}',{headers})
}
export async function PUT(req: Request){
  if(req.headers.get('sec-fetch-site')==='cross-site'||!req.headers.get('Content-Type')?.startsWith('application/json'))return new Response(null,{status:403})
  const body=await req.text()
  if(new TextEncoder().encode(body).length>1750000)return new Response(null,{status:413})
  let input
  try {input=JSON.parse(body)}catch{return new Response(null,{status:400})}
  const parsed=schema.safeParse(input?.project)
  if(!parsed.success||!Number.isSafeInteger(input.version)||input.version<0)return Response.json({message:'Проверьте поля и ссылки.'},{status:400})
  const data=JSON.stringify(parsed.data)
  const db=env.DB!
  const result=await (input.version===0?
    db.prepare('INSERT OR IGNORE INTO workspace (id, version, data) VALUES (1, 1, ?)').bind(data):
    db.prepare('UPDATE workspace SET data=?, version=version+1 WHERE id=1 AND version=?').bind(data,input.version)).run()
  if(!result.meta.changes)return new Response(null,{status:409})
  return Response.json({version:input.version+1},{headers})
}
