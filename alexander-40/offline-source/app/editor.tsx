'use client'
import {localRequest,fileUrl} from '../storage'
import React,{useState} from 'react'
import {Paperclip,Check,Plus,X} from 'lucide-react'
import {overlaps,hhmm,kinds,rooms,sections,states,topics,seconds,type Project,type Plan,type Note,type Media,type Block,type Section} from './types'
import {FormButtons,Modal,icons,isBlock,isMedia,type Entry} from './components'
const maxFile=45*1024*1024
export function Editor({item,project,plan,busy,remove,save,close,existing}:{item:Entry,project:Project,plan:Plan,busy:boolean,remove:()=>void,save:(item:Entry)=>void,close:()=>void,existing:boolean}){
 const [e,set]=useState<Entry>(item)
 const [file,setFile]=useState<File|null>(null),[uploading,setUploading]=useState(false),[error,setError]=useState('')
 function patch(changes:Partial<Entry>){set(prev=>({...prev,...changes}) as Entry)}
 const clashes=isBlock(e)?overlaps(plan,e):[]
 const desc=isBlock(e)?'блок':isMedia(e)?'материал':'заметку'
 async function submit(event:React.FormEvent){
 event.preventDefault()
 if(!e.title.trim())return setError('Укажите название.')
 if(isBlock(e)){
 if(seconds(e.start)>=seconds(e.end))return setError('Конец должен быть позже начала. После полуночи используйте время от 00:00 до 11:59.')
 }else if(e.url&&!/^https?:\/\//i.test(e.url))return setError('Добавьте ссылку, которая начинается с https:// или http://.')
 setError('')
 if(file&&isMedia(e)){
 if(file.size>maxFile)return setError('Файл больше 45 МБ. Укажите ссылку на оригинал.')
 setUploading(true)
 try {
 const r=await localRequest('/api/files',{method:'POST',headers:{'Content-Type':file.type,'X-Media':'file'},body:file})
 if(!r.ok)throw Error('Не удалось загрузить файл. Проверьте формат и размер или добавьте ссылку.')
 const upload={...await r.json() as {key:string,type:string},name:file.name}
 patch({upload});setFile(null);save({...e,upload})
 }catch(err){setError((err as Error).message)}finally{setUploading(false)}
 }else save(e)
 }
 const requestClose=()=>{if(!uploading)close()}
 return <Modal title={(existing?'Изменить ':'Добавить ')+desc} close={requestClose}>
 <form onSubmit={submit}><div className="fields">
 <label>Название<input required maxLength={180} value={e.title} placeholder="Название" onChange={ev=>patch({title:ev.target.value})}/></label>
 {isBlock(e)&&<>
 <div className="fields2"><label>Начало<input required type="text" inputMode="text" pattern="([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?" title="ЧЧ:ММ или ЧЧ:ММ:СС" value={e.start} placeholder="18:00" onChange={ev=>patch({start:ev.target.value})}/></label>
 <label>Окончание<input required type="text" pattern="([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?" title="ЧЧ:ММ или ЧЧ:ММ:СС" value={e.end} placeholder="18:30" onChange={ev=>patch({end:ev.target.value})}/></label></div>
 <div className="fields2"><label>Зал<select value={e.room} onChange={ev=>patch({room:+ev.target.value})}>{['Акрил · 3D-стена','Лазер · Лазеры','Оба зала'].map((r,i)=><option value={i} key={r}>{r}</option>)}</select></label>
 <label>Тип блока<select value={e.kind} onChange={ev=>patch({kind:ev.target.value as Block['kind']})}>{kinds.map(k=><option key={k} value={k}>{icons[k][2]}</option>)}</select></label></div>
 {clashes.length>0&&<div className="warn conflict">В этом зале уже запланировано {clashes.map(x=>'«'+x.title+'» ('+hhmm(x.start)+' – '+hhmm(x.end)+')').join(', ')}. Если события идут параллельно, можно сохранить оба.</div>}
 <label>Краткое описание<input maxLength={400} value={e.about} onChange={ev=>patch({about:ev.target.value})} placeholder="Что увидят гости"/></label>
 </>}
 <div className="fields2">
 {isMedia(e)?<label>Категория<select value={e.topic} onChange={ev=>patch({topic:ev.target.value as Media['topic']})}>{topics.map(t=><option value={t} key={t}>{t}</option>)}</select></label>:<label>Раздел<select value={e.section} onChange={ev=>patch({section:ev.target.value as Section})}>{Object.entries(sections).map(([v,t])=><option value={v} key={v}>{t}</option>)}</select></label>}
 <label>Статус<select value={e.status} onChange={ev=>patch({status:+ev.target.value})}>{states.map((s,i)=><option value={i} key={s}>{s}</option>)}</select></label></div>
 {isMedia(e)?<label>Формат и хронометраж<input maxLength={180} value={e.meta} placeholder="00:30 · 3840 × 1200" onChange={ev=>patch({meta:ev.target.value})}/></label>:<label>Ответственный<input maxLength={180} value={e.owner} placeholder="Имя или роль" onChange={ev=>patch({owner:ev.target.value})}/></label>}
 <label>{isBlock(e)?'Сценарий и технические команды':isMedia(e)?'Текст и заметки к материалу':'Текст заметки'}<textarea rows={isBlock(e)?5:8} maxLength={25000} value={e.body} onChange={ev=>patch({body:ev.target.value})}/></label>
 {!isBlock(e)&&<label>Ссылка на референс<input type="url" maxLength={3000} placeholder="https://" value={e.url} onChange={ev=>patch({url:ev.target.value})}/></label>}
 {isMedia(e)&&!e.asset&&<label>Файл до 45 МБ · видео, изображение, аудио или PDF
 <input type="file" accept="image/png,image/jpeg,image/gif,image/webp,video/mp4,video/webm,video/quicktime,audio/mpeg,audio/wav,audio/mp4,application/pdf" onChange={ev=>setFile(ev.target.files?.[0]??null)}/>
 {e.upload&&!file&&<span className="check"><Paperclip size={15}/>{e.upload.name}<button type="button" className="icon" title="Открепить файл" onClick={()=>patch({upload:undefined})}><X size={15}/></button></span>}</label>}
 {isBlock(e)&&!!project.media.length&&<details className="attachments"><summary>Материалы из медиатеки ({e.materials.length})</summary>{project.media.map(m=><label key={m.id} className="check"><input type="checkbox" checked={e.materials.includes(m.id)} onChange={ev=>patch({materials:ev.target.checked?[...e.materials,m.id]:e.materials.filter(id=>id!==m.id)})}/>{m.title}</label>)}</details>}
 {error&&<div role="alert" className="err">{error}</div>}
 </div><FormButtons busy={busy||uploading} close={requestClose} remove={existing?remove:undefined}/></form>
 </Modal>
}
