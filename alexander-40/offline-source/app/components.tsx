'use client'
import {localRequest,fileUrl} from '../storage'
import React,{useEffect,useRef,useState} from 'react'
import {AudioLines,Box,CakeSlice,CalendarDays,Check,ChevronDown,Clapperboard,Clock3,Columns2,Copy,Dices,Disc3,Download,Ellipsis,ExternalLink,FileText,Film,FolderOpen,Guitar,Headphones,Layers3,Link2,MapPin,Martini,MicVocal,Moon,Music2,Pencil,Play,Route,Sunrise,Sunset,Theater,Trash2,Trophy,Users,Utensils,X,Zap, type LucideIcon} from 'lucide-react'
import {duration,hhmm,kinds,rooms,sections,span,states,type Block,type Note,type Media,type Section,type Plan,type Project} from './types'
import masters from './masters.json'
export type Entry = Block|Note|Media
export const isBlock=(e:Entry):e is Block=>'start' in e
export const isMedia=(e:Entry):e is Media=>'topic' in e
export const newId=()=>crypto.randomUUID()
export const icons:Record<Block['kind'],[LucideIcon,string,string]>={
 greet:[Martini,'#ff994f','Встреча'],sun:[Sunset,'#ff8752','Закат'],film:[Clapperboard,'#c098ff','Кино'],food:[Utensils,'#f4b757','Ужин'],mic:[MicVocal,'#74b9ff','Речь'],theatre:[Theater,'#f282aa','Театр'],dice:[Dices,'#79d6ae','Игра'],guitar:[Guitar,'#ec9862','Гитара'],prize:[Trophy,'#ffbb5c','Призы'],friends:[Users,'#76d4b8','Гости'],cake:[CakeSlice,'#f292af','Торт'],move:[Route,'#e4ad55','Переход'],laser:[Zap,'#bc99ff','Лазеры'],dj:[Headphones,'#8ea6ff','Диджей'],night:[Moon,'#a695f4','Ночь'],rise:[Sunrise,'#ff9b61','Рассвет'],music:[Music2,'#ee91aa','Музыка']
}
export function Art({kind}:{kind:Block['kind']}){
 const [I,color]=icons[kind]
 return <span className="art" style={{color,background:color+'17'}}><I size={23}/></span>
}
export function Zone({room}:{room:number}){
 const I=[Box,Zap,Layers3][room]
 return <span className={'zone z'+room} title={['Акрил · 3D-стена','Лазер · Лазерное шоу','Оба зала'][room]}><I size={16}/>{rooms[room]}</span>
}
export function Select({value,onChange,label,options,children,className='',disabled=false}:{value:string|number,onChange:(v:string)=>void,label:string,options:readonly (string|[string,string])[],children?:React.ReactNode,className?:string,disabled?:boolean}){
 const values=options.map((o,i)=>typeof o==='string'?[String(i),o]:o)
 return <span className={'select '+className} onClick={e=>e.stopPropagation()}>{children??values.find(v=>v[0]===String(value))?.[1]}<ChevronDown size={15}/><select aria-label={label} value={value} onChange={e=>onChange(e.target.value)} disabled={disabled}>{values.map(([id,text])=><option key={id} value={id}>{text}</option>)}</select></span>
}
export function Status({item,change,disabled=false}:{item:Entry,change:(item:Entry)=>void,disabled?:boolean}){
 return <Select value={item.status} label={'Статус · '+item.title} onChange={v=>change({...item,status:Number(v)})} options={states} className={'status s'+item.status} disabled={disabled}><i/>{states[item.status]}</Select>
}
export function Modal({title,children,close,wide=false,small=false}:{title:string,children:React.ReactNode,close:()=>void,wide?:boolean,small?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
 const d=dialog.current!;d.showModal();document.body.style.overflow='hidden'
 return ()=>{d.close();document.body.style.overflow=''}
 },[])
 return <dialog aria-label={title} className={wide?'wide':small?'small':''} ref={dialog} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dialog.current)close()}}><div className="modal"><div className="modalhead"><h2>{title}</h2><button className="icon" aria-label="Закрыть" onClick={close}><X size={21}/></button></div>{children}</div></dialog>
}
export function FormButtons({close,busy,label='Сохранить',remove}:{close:()=>void,busy:boolean,label?:string,remove?:()=>void}){
 return <div className="buttons">{remove&&<button type="button" className="danger ghost" onClick={remove} disabled={busy}><Trash2 size={17}/>Удалить</button>}<span/><button type="button" className="secondary" onClick={close} disabled={busy}>Отмена</button><button type="submit" className="primary" disabled={busy}>{busy?'Сохраняю…':label}</button></div>
}
export function RowMenu({edit,duplicate,remove}:{edit:()=>void,duplicate:()=>void,remove:()=>void}){
 const [open,set]=useState(false), ref=useRef<HTMLDivElement>(null)
 useEffect(()=>{
 if(!open)return
 const down=(e:Event)=>{if(!ref.current?.contains(e.target as Node))set(false)}
 const key=(e:KeyboardEvent)=>{if(e.key==='Escape')set(false)}
 document.addEventListener('pointerdown',down);document.addEventListener('keydown',key)
 return ()=>{document.removeEventListener('pointerdown',down);document.removeEventListener('keydown',key)}
 },[open])
 return <div className="rowmenu" ref={ref} onClick={e=>e.stopPropagation()}><button className="icon" aria-label="Действия с блоком" aria-expanded={open} onClick={()=>set(!open)}><Ellipsis size={21}/></button>{open&&<div className={'popover '+(ref.current!.getBoundingClientRect().bottom+155>innerHeight?'up':'')} onClick={()=>set(false)}><button onClick={edit}><Pencil/>Изменить</button><button onClick={duplicate}><Copy/>Дублировать</button><button onClick={remove} className="danger"><Trash2/>Удалить</button></div>}</div>
}
export function dateLabel(date:string){return new Date(date+'T12:00:00Z').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).replace(/\s*г\.$/,'')}
export function Hero({project,plan,play,settings}:{project:Project,plan:Plan,play?:()=>void,settings:()=>void}){
 return <header className="hero"><div className="wrap">
 <div className="eyebrow"><span/>Юбилей Александра</div>
 <h1>От заката<br/><em>до рассвета</em></h1>
 <button className="meta" title="Изменить данные события" onClick={settings}><span><CalendarDays/>{dateLabel(project.date)}</span><span><Clock3/>{span(plan)}</span><span><MapPin/>{project.place}</span></button>
 {play&&<button className="teaser" onClick={play}><Play size={15} fill="currentColor"/>Смотреть тизер</button>}
 </div></header>
}
export function Source({item,posterOnly=false,autoplay=false}:{item:Media,posterOnly?:boolean,autoplay?:boolean}){
 const img=item.asset&&['bike','stage','mask'].includes(item.asset)
 const pdf=item.asset==='concept'||item.upload?.type==='application/pdf'
 const type=item.upload?.type||(img?'image/webp':item.asset&&!pdf?'video/mp4':'')
 const video=type.startsWith('video'),audio=type.startsWith('audio')
 const url=item.upload?fileUrl(item.upload.key):item.asset?'./media/'+item.asset+(img?'.webp':pdf?'.pdf':'.mp4'):''
 const poster=item.asset?'./media/'+item.asset+(pdf?'.jpg':'.webp'):''
 if(posterOnly)return <div className={'thumb '+(item.topic==='3D-стена'||item.topic==='Перебивка'?'fit':'')}>{poster?<img src={poster} alt="" loading="lazy"/>:type.startsWith('image')?<img src={url} alt="" loading="lazy"/>:video?<Film/>:audio?<AudioLines/>:pdf?<FileText/>:item.url?<Link2/>:<FileText/>}{video&&<i><Play size={17} fill="currentColor"/></i>}</div>
 return <>{video?<video playsInline controls autoPlay={autoplay} preload="metadata" poster={poster} src={url} loop={item.topic==='Перебивка'}/>:type.startsWith('image')?<img className="fullimg" src={url} alt={item.title}/>:audio?<audio src={url} controls/>:null}
 <div className="sourcelinks">
 {pdf&&<a target="_blank" rel="noopener noreferrer" href={url}><FileText/>Открыть PDF</a>}
 {item.asset&&masters[item.asset as keyof typeof masters]&&<a href={masters[item.asset as keyof typeof masters].url} target="_blank" rel="noopener noreferrer"><ExternalLink/>Оригинал в библиотеке</a>}
 {item.upload&&<a href={url} download={item.upload.name}><Download/>Скачать файл</a>}
 {item.url&&<a target="_blank" rel="noopener noreferrer" href={item.url}><Link2/>Открыть ссылку</a>}
 </div></>
}
export function Comparison({media,plans,active,select,open,promote}:{media:Media[],plans:Plan[],active:Plan,select:(id:string)=>void,open:(p:Plan,clone:boolean)=>void,promote:(p:Plan)=>void}){
 const [second,setSecond]=useState(''),[diff,setDiff]=useState(true)
 const b=plans.find(p=>p.id===second&&p!==active)??plans.find(p=>p!==active)
 const pool=plans.map(p=>[p.id,p.title] as [string,string])
 const compared=[active,b].filter(Boolean) as Plan[]
 const list=timelinePairs(active,b)
 return <>
 <div className="compare">{compared.map((p,i)=><div className="option" key={p.id}><div className="flex">
 <Select label={i?'Второй вариант':'Первый вариант'} value={p.id} options={pool.filter(x=>x[0]!==compared[1-i]?.id||i===0)} onChange={v=>{if(!i){if(v===b?.id)setSecond(active.id);select(v)}else setSecond(v)}}/>
 <button className="icon" title="Изменить вариант" onClick={()=>open(p,false)}><Pencil size={17}/></button>
 </div><div className="planmeta">{span(p)} · Блоков {p.blocks.length}</div><p>{p.about}</p>
 <div className="flex"><button className="secondary" onClick={()=>promote(p)}>{i===0?<><Check size={16}/>Текущий</>:'Открыть программу'}</button>
 <button className="icon" title="Создать копию" onClick={()=>open(p,true)}><Copy size={17}/></button></div></div>)}</div>
 {b?<><div className="flex gapmore"><h3>Различия в программе</h3><label className="check"><input type="checkbox" checked={diff} onChange={e=>setDiff(e.target.checked)}/>Только отличия</label></div>
 <div className="diffgrid"><strong>{active.title}</strong><strong>{b.title}</strong>
 {list.filter(row=>!diff||row.changed).map(({pair,changed},idx)=><React.Fragment key={idx}>{pair.map((e,i)=><div key={i} className={changed?'changed':''}>{e?<><b>{hhmm(e.start)} – {hhmm(e.end)}</b><h4>{e.title}</h4><small>{rooms[e.room]} · {states[e.status]}</small><p>{e.about}</p><details><summary>Сценарий и команда</summary><p>{sections[e.section]} · {icons[e.kind][2]}</p><p>{e.owner}</p><p>{e.body}</p>{e.materials.length>0&&<p>Материалы · {e.materials.map(id=>media.find(m=>m.id===id)?.title).filter(Boolean).join(', ')}</p>}</details></>:<span>Нет блока</span>}</div>)}</React.Fragment>)}</div>
 {!list.some(row=>row.changed)&&diff&&<div className="empty">Тайминг и содержание блоков совпадают.</div>}</>:<div className="empty">Создайте копию программы, чтобы сравнить изменения.</div>}</>
}
function timelinePairs(a:Plan,b?:Plan){
 const out:{pair:(Block|undefined)[],changed:boolean,time:number}[]=[]
 const seen=new Set<string>()
 for(const e of [...a.blocks,...b?.blocks??[]]){
 if(seen.has(e.id))continue
 seen.add(e.id)
 const pair=[a.blocks.find(x=>x.id===e.id),b?.blocks.find(x=>x.id===e.id)]
 out.push({pair,changed:JSON.stringify(pair[0])!==JSON.stringify(pair[1]),time:parseInt(e.start.replaceAll(':','').padEnd(6,'0'))+(e.start<'12'?240000:0)})
 }
 return out.sort((x,y)=>x.time-y.time)
}
