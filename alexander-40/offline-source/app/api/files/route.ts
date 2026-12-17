import {env} from 'cloudflare:workers'
export const dynamic='force-dynamic'
const allowed=['video/mp4','video/webm','video/quicktime','image/png','image/jpeg','image/webp','image/gif','application/pdf','audio/mpeg','audio/wav','audio/mp4']
export async function POST(req: Request){
  if(req.headers.get('sec-fetch-site')==='cross-site'||req.headers.get('x-media')!=='file')return new Response(null,{status:403})
  const type=req.headers.get('content-type')||''
  const length=Number(req.headers.get('content-length'))
  if(!allowed.includes(type)||!req.body)return new Response(null,{status:415})
  if(length<=0||length>45*1024*1024)return new Response(null,{status:413})
  const key=crypto.randomUUID()
  await env.BUCKET!.put(key,req.body,{httpMetadata:{contentType:type}})
  return Response.json({key,type})
}
export async function GET(req: Request){
  const id=new URL(req.url).searchParams.get('id')||''
  if(!/^[a-f0-9-]{36}$/.test(id))return new Response(null,{status:404})
  const range=req.headers.get('range')
  const obj=await env.BUCKET!.get(id,range?{range:req.headers}:{})
  if(!obj||!('body' in obj))return new Response(null,{status:404})
  const headers=new Headers({'X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Cache-Control':'private, max-age=3600','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'self'"})
  obj.writeHttpMetadata(headers)
  const r=obj.range
  if(r&&'offset' in r&&r.offset!=null&&r.length){
    headers.set('Content-Range','bytes '+r.offset+'-'+(r.offset+r.length-1)+'/'+obj.size)
    headers.set('Content-Length',String(r.length))
    return new Response(obj.body,{status:206,headers})
  }
  headers.set('Content-Length',String(obj.size))
  return new Response(obj.body,{headers})
}
