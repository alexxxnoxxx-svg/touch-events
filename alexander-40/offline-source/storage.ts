const urls=new Map()
export const fileUrl=(id:string)=>urls.get(id)||''
const database=new Promise<IDBDatabase>((ok,fail)=>{
 const req=indexedDB.open('after-sunset-40-v1',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('data')
 req.onsuccess=()=>ok(req.result)
 req.onerror=()=>fail(req.error)
})
async function run(action:(s:IDBObjectStore)=>IDBRequest){
 const db=await database
 return new Promise<any>((ok,fail)=>{
 const tx=db.transaction('data','readwrite')
 const req=action(tx.objectStore('data'))
 tx.oncomplete=()=>ok(req.result)
 tx.onabort=()=>fail(tx.error)
 })
}
export async function localRequest(path:string,opts:any){
 if(path==='/api/files'){
  const key=crypto.randomUUID(),file=opts.body
  await run(s=>s.put(file,key))
  urls.set(key,URL.createObjectURL(file))
  return Response.json({key,type:file.type})
 }
 if(opts.method==='PUT'){
  const data=JSON.parse(opts.body)
  let conflict=false
  await run(s=>{
   const req=s.get('project')
   req.onsuccess=()=>{
    if((req.result?.version||0)!==data.version)conflict=true
    else {data.version++;s.put(data,'project')}
   }
   return req
  })
  return Response.json({version:data.version},{status:conflict?409:200})
 }
 const data=await run(s=>s.get('project'))||{version:0}
 for(const m of data.project?.media||[]){
  const id=m.upload?.key
  if(id&&!urls.has(id)){const blob=await run(s=>s.get(id));if(blob)urls.set(id,URL.createObjectURL(blob))}
 }
 return Response.json(data)
}
