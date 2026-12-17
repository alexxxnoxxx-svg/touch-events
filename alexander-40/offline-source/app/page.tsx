'use client'
import {localRequest,fileUrl} from '../storage'
import React,{useEffect,useRef,useState} from 'react'
import {AudioLines,Box,CalendarDays,Check,ChevronDown,ChevronRight,CircleCheck,Clapperboard,Clock3,Columns2,Copy,FileText,FolderOpen,Guitar,Headphones,Layers3,LayoutGrid,ListChecks,Menu,MicVocal,PartyPopper,Pencil,Play,Plus,Printer,Search,Settings2,SlidersHorizontal,Theater,Trash2,Users,X,Zap,Link2,Ellipsis, type LucideIcon} from 'lucide-react'
import {overlaps,duration,hhmm,rooms,sections,span,states,timeline,topics,type Block,type Note,type Media,type Section,type Plan,type Project} from './types'
import {initial} from './content'
import {Art,Comparison,FormButtons,Hero,Modal,RowMenu,Select,Source,Status,Zone,dateLabel,isBlock,isMedia,newId,type Entry} from './components'
import {Editor} from './editor'
type View='program'|'fun'|Section|'compare'|'tasks'|'media'
type Group=[string,[View,string,LucideIcon][]]
const nav:Group[]=[
 ['Планирование',[['program','Программа',CalendarDays],['story','Сценарий',FileText],['fun','Развлечения',PartyPopper],['compare','Варианты',Columns2],['tasks','Согласования',CircleCheck]]],
 ['Шоу и артисты',[['host','Ведущий',MicVocal],['sabrage','Сабраж Шоу',Theater],['band','Кавер-группа',Guitar],['dj','DJ-хедлайнер',Headphones],['laser','Лазерное шоу',Zap],['games','Интерактивы',Users]]],
 ['Контент',[['wall','3D-стена',Box],['media','Медиатека',Clapperboard]]]
]
const pages:Record<View,string>={...sections,story:'Сценарий вечера',fun:'Развлекательная программа',program:'Программа вечера',compare:'Сравнение вариантов',tasks:'Согласования',wall:'3D-полигональная стена',media:'Медиатека',games:'Интерактивы для гостей'}
const intro:Partial<Record<View,string>>={
 fun:'Выступления, музыкальные сеты и игры. Выберите раздел или откройте нужный блок в расписании.',
 story:'От первого гостя до последнего аккорда. Команды на свет, звук и видео даёт режиссёр.',
 host:'Короткие выходы в стиле ночного радио. Четыре ноты гитары вместо длинных подводок.',
 sabrage:'Театр импровизации «Сабраж Шоу Москва» приглашён. В центре сюжета два Саши и один мотоцикл.',
 band:'Акустика в «Акриле» и два электрических сета в «Лазере».',
 dj:'От живых барабанов до рассвета. В полночь за пультом помогают друзья.',
 games:'Гости выбирают, что им по душе. Участвовать можно и без микрофона.',
 laser:'Зал «Лазер». Старт по сигналу режиссёра, когда гости перешли из «Акрила».',
 wall:'Зал «Акрил». Проверить маску и развёртку на площадке. Для показа использовать оригиналы.',
 media:'Видео, рабочие тексты и референсы. В плеере открываются копии для просмотра.',
 compare:'Сравните тайминг и содержание. Копии программы можно редактировать независимо.',
 tasks:'Решения по текущей программе, общие заметки команды и материалы.',
 admin:'Площадка, техническая готовность и решения до открытия дверей.'
}
type Dialog={kind:'item'|'edit'|'delete',item:Entry}|{kind:'settings'}|{kind:'plan'|'delplan',plan:Plan}
function upsert<T extends {id:string}>(arr:T[],item:T){return arr.some(x=>x.id===item.id)?arr.map(x=>x.id===item.id?item:x):[...arr,item]}
function pretty(item:Entry){return isBlock(item)?hhmm(item.start)+' · '+rooms[item.room]:isMedia(item)?item.topic:sections[item.section]}
function newEntry(view:View):Note{return {id:newId(),title:'',body:'',section:view in sections?view as Section:'admin',owner:'',url:'',status:1}}
function Brand(){return <><img src="./favicon.svg" alt=""/><b>Александр <em>40</em></b></>}
export default function Workspace(){
 const [project,setProject]=useState<Project>(initial),version=useRef(-1)
 const [view,setView]=useState<View>('program'),[drawer,setDrawer]=useState(false)
 const [focus,setFocus]=useState(''),[room,setRoom]=useState(-1),[status,setStatus]=useState(-1),[topic,setTopic]=useState(-1)
 const [query,setQuery]=useState(''),[search,setSearch]=useState(false)
 const [modal,setModal]=useState<Dialog|null>(null),[busy,setBusy]=useState(false),[offline,setOffline]=useState(false)
 const [toast,setToast]=useState(''),[fail,setFail]=useState(''),timer=useRef<ReturnType<typeof setTimeout>|null>(null)
 const plan=project.plans.find(p=>p.id===(focus||project.main))??project.plans.find(p=>p.id===project.main)!
 const blocks=timeline(plan),all:Entry[]=[...blocks,...project.notes,...project.media]
 const count=(i:number)=>all.filter(x=>x.status===i).length
 const entries=(x:Entry)=>isBlock(x)?blocks:isMedia(x)?project.media:project.notes
 function alert(text:string){if(timer.current)clearTimeout(timer.current);setToast(text);timer.current=setTimeout(()=>setToast(''),2700)}
 function resetFilters(){setRoom(-1);setTopic(-1);setStatus(-1);setSearch(false);setQuery('')}
 function showModal(m:Dialog|null){setModal(m);setFail('')}
 function go(v:View){setView(v);setDrawer(false);resetFilters();showModal(null);window.scrollTo(0,0);if(location.hash!=='#'+v)location.hash=v}
 useEffect(()=>{
 function hash(){const name=location.hash.slice(1)||'program';if(Object.hasOwn(pages,name)){setView(name as View);resetFilters();setDrawer(false);setModal(null);setFail('');window.scrollTo(0,0)}}
 hash();window.addEventListener('hashchange',hash)
 function key(e:KeyboardEvent){if(e.key==='Escape')setDrawer(false)}
 window.addEventListener('keydown',key)
 return ()=>{window.removeEventListener('hashchange',hash);window.removeEventListener('keydown',key)}
 },[])
 async function refresh(){
 try{const response=await localRequest('/api/project',{cache:'no-store'})
 if(!response.ok)throw Error()
 const r=await response.json() as {version:number,project?:Project}
 if(typeof r.version!=='number')throw Error()
 if(r.version>version.current){setProject(r.project||initial);version.current=r.version}
 setOffline(false)
 }catch{setOffline(true)}
 }
 useEffect(()=>{
 if(busy||modal)return
 refresh()
 const poll=()=>{if(!document.hidden)refresh()}
 const t=setInterval(poll,25000);window.addEventListener('focus',poll)
 return ()=>{clearInterval(t);window.removeEventListener('focus',poll)}
 },[busy,modal])
 async function commit(next:Project,message='Изменения сохранены',after?:()=>void){
 if(busy)return
 if(version.current<0){setFail('Данные ещё загружаются. Повторите сохранение.');await refresh();return}
 setBusy(true);setFail('')
 try{
 const res=await localRequest('/api/project',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({project:next,version:version.current})})
 if(res.status===409){await refresh();throw Error('Программа изменилась в другом окне. Проверьте свежую версию перед повторным сохранением.')}
 if(res.status===413)throw Error('Слишком много текста. Сократите заметку или приложите файл.')
 if(res.status===400)throw Error('Проверьте название, время и формат ссылок.')
 if(!res.ok)throw Error()
 const r=await res.json() as {version:number};version.current=r.version;setProject(next);setModal(null);alert(message);after?.()
 }catch(err){const m=(err as Error).message;setFail(m&&!(err instanceof TypeError)?m:'Сохранить не удалось. Проверьте соединение и попробуйте ещё раз.')}
 finally{setBusy(false)}
 }
 const edit=(item:Entry)=>showModal({kind:'edit',item})
 const detail=(item:Entry)=>showModal({kind:'item',item})
 const remove=(item:Entry)=>showModal({kind:'delete',item})
 const change=(e:Entry)=>{
 const next=isBlock(e)?{...project,plans:upsert(project.plans,{...plan,blocks:upsert(plan.blocks,e)})}:isMedia(e)?{...project,media:upsert(project.media,e)}:{...project,notes:upsert(project.notes,e)}
 const added=!entries(e).some(x=>x.id===e.id)
 commit(next,added?'Добавлено':'Изменения сохранены',()=>{if(added)resetFilters()})
 }
 function erase(item:Entry){
 const keep=(e:Entry)=>e.id!==item.id
 const next=isBlock(item)?{...project,plans:upsert(project.plans,{...plan,blocks:blocks.filter(keep)})}:isMedia(item)?{...project,media:project.media.filter(keep),plans:project.plans.map(p=>({...p,blocks:p.blocks.map(b=>({...b,materials:b.materials.filter(id=>id!==item.id)}))}))}:{...project,notes:project.notes.filter(keep)}
 commit(next,'Удалено')
 }
 function newBlock(){
 const start=blocks.length?span(plan).split(' – ')[1]:'17:00'
 const [hour,min]=start.split(':').map(Number)
 const end=String((hour+Number(min>=30))%24).padStart(2,'0')+':'+String((min+30)%60).padStart(2,'0')
 edit({...newEntry(view),start,end,owner:'',about:'',materials:[],kind:'mic',room:room<0?0:room,section:'story'})
 }
 function openPlan(p:Plan,clone:boolean){showModal({kind:'plan',plan:clone?{...p,id:newId(),title:p.title+' · копия'}:p})}
 const promote=(p:Plan)=>{setFocus(p.id);go('program')}
 function filter(e:Entry){
 const str=[e.title,e.body,pretty(e),isBlock(e)?e.about:'',isMedia(e)?e.meta:e.owner].join(' ').toLowerCase()
 return (status===-1||e.status===status)&&(!query.trim()||str.includes(query.trim().toLowerCase()))
 }
 const matches=blocks.filter(e=>filter(e)&&(room<0||room===e.room||e.room===2))
 const searchButton=<button className={'icon square '+(search?'active':'')} aria-label={search?'Закрыть поиск':'Поиск'} title="Поиск" onClick={()=>{setSearch(!search);setQuery('')}}>{search?<X/>:<Search/>}</button>
 const searchField=search&&<div className="searchfield"><Search size={19}/><input autoFocus aria-label="Поиск по разделу" placeholder="Поиск по разделу" value={query} onChange={e=>setQuery(e.target.value)}/></div>
 const statusFilter=<Select label="Фильтр по статусу" className="filter" value={status} options={[['-1','Все статусы'],...states.map((s,i)=>[String(i),s] as [string,string])]} onChange={v=>setStatus(+v)}><SlidersHorizontal size={16}/>{states[status]||'Все статусы'}</Select>
  const funBlocks=blocks.filter(b=>!['hello','cross','pause'].includes(b.id))
 const choosePlan=<Select className="planselect" label="Вариант программы" value={plan.id} onChange={v=>{setFocus(v);resetFilters()}} options={project.plans.map(p=>[p.id,p.title] as [string,string])}/>
 const badge=(e:Entry)=><Status item={e} change={change} disabled={busy}/>
 const empty=<div className="empty"><p>Здесь пока ничего нет.</p>{(status>=0||query||room>=0||topic>=0)&&<button className="secondary" onClick={resetFilters}>Сбросить фильтры</button>}</div>
 const teaser=project.media.find(m=>m.asset==='teaser')
 const close=()=>{if(!busy)showModal(null)}
 const decisionCount=count(2)
 const newMedia=()=>edit({id:newId(),title:'',status:1,url:'',body:'',meta:'',topic:view==='wall'?'3D-стена':topics[topic]??'Референс'})
 function blockList(list:Block[],full=false){return list.length?<div className={'timeline '+(full?'full':'')}>{list.map(e=>
 <div className={'event '+(e.room===1?'night':'')} key={e.id}>
 <div className="time"><b className={hhmm(e.start).length>5?"precise":""}>{hhmm(e.start)}</b><span>{duration(e)}</span></div>
 <div className="track"><i/></div>
 <article className="card" onClick={()=>detail(e)}>
 <div className="cardmain">
 <Art kind={e.kind}/><button className="cardtitle"><strong>{e.title}</strong><span>{e.about||e.owner}</span>{!!overlaps(plan,e).length&&<small className="collision">Совпадает время в зале</small>}</button>
 <Zone room={e.room}/><div className="statewrap">{badge(e)}</div>
 <RowMenu edit={()=>edit(e)} duplicate={()=>edit({...e,id:newId(),title:e.title+' · копия',status:1})} remove={()=>remove(e)}/>
 </div>
 {full&&<div className="scriptbody"><p>{e.body}</p><small>{e.owner} · до {hhmm(e.end)}</small></div>}
 </article></div>)}</div>:empty}
 function notesList(list:Note[]){return <div className="notes">{list.map(n=><article className="note" key={n.id}>
 <div className="flex"><small>{n.owner||sections[n.section]}</small>{badge(n)}</div>
 <h3>{n.title}</h3><p>{n.body}</p>
 <div className="flex"><button className="ghost" onClick={()=>edit(n)}><Pencil size={15}/>Изменить</button>{n.url&&<a href={n.url} target="_blank" rel="noopener noreferrer"><Link2 size={16}/>Референс</a>}</div>
 </article>)}</div>}
 function gallery(list:Media[]){return list.length?<div className="gallery">{list.map(m=><article key={m.id} className="medium">
 <button className="openmedia" onClick={()=>detail(m)}><Source item={m} posterOnly/><small>{m.topic} · {m.meta||'Материал'}</small><strong>{m.title}</strong></button>
 <div className="flex">{badge(m)}<button className="icon" title="Изменить материал" onClick={()=>edit(m)}><Pencil size={16}/></button></div>
 </article>)}</div>:empty}
 function standard(){
 const list=project.notes.filter(e=>e.section===view)
 const events=view==='story'?blocks:blocks.filter(b=>b.section===view)
 const related=project.media.filter(m=>view==='wall'?['Перебивка','3D-стена'].includes(m.topic):view==='laser'?m.id==='stage':view==='story'?m.id==='concept':false)
 return <>
 {view==='story'&&<div className="subhead"><h3>{dateLabel(project.date)} · {span(plan)}</h3>{choosePlan}</div>}
 {view==='wall'&&<div className="subhead"><h3>Контент для проекции</h3>{project.media.some(m=>m.id==='compare')&&<button className="secondary" onClick={()=>detail(project.media.find(m=>m.id==='compare')!)}><Play size={16}/>Сравнить ролики</button>}</div>}
 {view==='wall'&&gallery(related)}
 {!!list.length&&notesList(list)}
 {!!events.length&&<><div className="subhead"><h3>Тайминг · {plan.title}</h3>{view!=='story'&&choosePlan}</div>{blockList(events,true)}</>}
 {view!=='wall'&&related.length>0&&<><div className="subhead"><h3>Материалы</h3></div>{gallery(related)}</>}
 {!events.length&&!list.length&&!related.length&&empty}
 </>
 }
 const norm=view!=='program'
 const newNote=()=>edit(newEntry(view))
 return <div className="shell">
 <div className="mobilebar"><button className="icon" aria-label="Открыть меню" onClick={()=>setDrawer(true)}><Menu/></button><button className="brand" onClick={()=>go('program')}><Brand/></button><button className="icon" aria-label="Параметры события" onClick={()=>showModal({kind:'settings'})}><Settings2/></button></div>
 {drawer&&<div className="scrim" onClick={()=>setDrawer(false)}/>}
 <aside className={drawer?'shown':''}>
 <div className="brandrow"><button className="brand" onClick={()=>go('program')}><Brand/></button><button className="icon closemenu" aria-label="Закрыть меню" onClick={()=>setDrawer(false)}><X/></button></div>
 <nav>{nav.map(([title,items])=><div className="group" key={title}><div className="navtitle">{title}</div>
 {items.map(([v,t,I])=><button key={v} className={view===v?'current':''} aria-current={view===v?'page':undefined} onClick={()=>go(v)}><I/>{t}{v==='tasks'&&decisionCount>0&&<span className="counter">{decisionCount}</span>}</button>)}</div>)}</nav>
 <div className="sidebarfoot"><button className="settings" onClick={()=>showModal({kind:'settings'})}><Settings2 size={19}/>Настройки события</button></div>
 </aside>
 <main>{!norm&&<Hero project={project} plan={plan} play={teaser?()=>detail(teaser):undefined} settings={()=>showModal({kind:'settings'})}/>}
 <section className={'wrap content '+(norm?'inner':'')}>
 {norm&&<div className="crumb"><button onClick={()=>go('program')}>Александр 40</button><ChevronRight size={14}/>{pages[view]}</div>}
 <div className="mainhead">
 <h2>{pages[view]}</h2>
 <div className="actions">
 {view==='program'?<><button className="secondary" onClick={()=>go('compare')}><Columns2/>Сравнить<span className="optional"> варианты</span></button><button className="primary" onClick={newBlock}><Plus/>Добавить блок</button></>:
 view==='compare'?<button className="primary" onClick={()=>openPlan(plan,true)}><Plus/>Создать вариант</button>:
 view==='fun'?<button className="primary" onClick={newBlock}><Plus/>Добавить блок</button>:
 view==='media'?<button className="primary"  onClick={newMedia}><Plus/>Добавить материал</button>:
 <>{view==='story'&&<button className="secondary" onClick={()=>window.print()}><Printer/>Печать</button>}{view==='wall'&&<button className="secondary" onClick={newMedia}><Plus/>Материал</button>}<button className="primary" onClick={newNote}><Plus/>{view==='tasks'?'Добавить решение':'Добавить заметку'}</button></>}
 </div>
 </div>
 {norm&&<p className="intro">{intro[view]}</p>}
 {offline&&<div className="warn">Нет связи с сервером. <button onClick={refresh}>Повторить подключение</button></div>}
 {!modal&&fail&&<div role="alert" className="err">{fail}</div>}
 {view==='program'?<>
 <div className="toolbar">
 <div className="segments">
 <button className={room===-1?'selected':''} onClick={()=>setRoom(-1)}>Все залы</button>
 <button className={room===0?'selected':''} onClick={()=>setRoom(0)}><Box className="cube"/>3D-стена</button>
 <button className={room===1?'selected':''} onClick={()=>setRoom(1)}><Zap className="beam"/>Лазеры</button></div>
 <div className="tools">{statusFilter}{searchButton}</div></div>
 {plan.id!==project.main&&<div className="warn">Открыт вариант «{plan.title}». <button onClick={()=>setFocus('')}>К основному</button><button onClick={()=>commit({...project,main:plan.id},'Основной вариант изменён')}>Сделать основным</button></div>}
 {searchField}{blockList(matches)}
 <div className="endline">{choosePlan}<span>{matches.length} из {blocks.length} блоков</span><button className="secondary" onClick={()=>go('story')}><FileText/>Сценарий</button></div>
 </>:view==='fun'?<>
 <div className="quicklinks">{nav[1][1].map(([v,t,I])=><button key={v} className="secondary" onClick={()=>go(v)}><I/>{t}</button>)}</div>
 <div className="toolbar"><div className="tools">{choosePlan}{statusFilter}{searchButton}</div></div>{searchField}
 {blockList(funBlocks.filter(filter))}
 </>:view==='compare'?<>
 <Comparison media={project.media} plans={project.plans} active={plan} select={setFocus} open={openPlan} promote={promote}/>
 <div className="subhead"><h3>Основной вариант</h3><Select label="Основной вариант" value={project.main} options={project.plans.map(p=>[p.id,p.title] as [string,string])} onChange={v=>commit({...project,main:v},'Основной вариант изменён',()=>setFocus(v))}/></div>
 </>:view==='media'?<>
 <div className="toolbar"><div className="tools"><Select label="Категория" options={['Все материалы',...topics]} value={topic+1} onChange={v=>setTopic(+v-1)}/>{statusFilter}{searchButton}</div></div>{searchField}
 {gallery(project.media.filter(e=>filter(e)&&(topic<0||topics[topic]===e.topic)))}
 </>:view==='tasks'?<>
 <div className="stats">{states.map((s,i)=><button onClick={()=>setStatus(status===i?-1:i)} className={'stat s'+i+(status===i?' chosen':'')} key={s}><b>{count(i)}</b>{s}</button>)}</div>
 <div className="toolbar"><div className="tools">{choosePlan}{statusFilter}{searchButton}</div></div>{searchField}
 <div className="tasks">{all.filter(filter).sort((a,b)=>b.status-a.status).map(e=><article key={e.id} className="task"><button onClick={()=>detail(e)}><strong>{e.title}</strong><span>{pretty(e)}{!isMedia(e)&&e.owner&&' · '+e.owner}</span></button>{badge(e)}<button className="icon" title="Изменить" onClick={()=>edit(e)}><Pencil size={16}/></button></article>)}{!all.some(filter)&&empty}</div>
 </>:standard()}
 </section></main>
 {modal?.kind==='edit'&&<Editor item={modal.item} plan={plan} existing={entries(modal.item).some(e=>e.id===modal.item.id)} busy={busy} save={change} remove={()=>remove(modal.item)} close={close} project={project}/>}
 {modal?.kind==='item'&&(()=>{
 const e=modal.item
 return <Modal title={e.title} wide={isMedia(e)&&!!(e.asset||e.upload)} close={close}>
 <div className="detail">
 {isMedia(e)&&<Source item={e} autoplay/>}
 <div className="flex"><small>{pretty(e)}{isBlock(e)?' · '+duration(e):isMedia(e)&&e.meta?' · '+e.meta:''}</small>{badge(e)}</div>
 {isBlock(e)&&<h3>{hhmm(e.start)} – {hhmm(e.end)} · {rooms[e.room]}</h3>}
 {!isMedia(e)&&e.owner&&<p className="owner">{e.owner}</p>}
 {isBlock(e)&&e.about&&<p>{e.about}</p>}
 {e.body&&<p className="prose">{e.body}</p>}
 {!isMedia(e)&&!isBlock(e)&&e.url&&<a href={e.url} rel="noreferrer" target="_blank"><Link2 size={16}/>Открыть референс</a>}
 {isBlock(e)&&!!e.materials.length&&<div className="related"><small>Материалы</small>{project.media.filter(m=>e.materials.includes(m.id)).map(m=><button key={m.id} onClick={()=>detail(m)}><Clapperboard size={17}/>{m.title}<ChevronRight size={16}/></button>)}</div>}
 </div>
 <div className="buttons">{!isMedia(e)&&<button className="secondary" onClick={()=>go(e.section)}>{sections[e.section]}</button>}<span/><button className="primary" onClick={()=>edit(e)}><Pencil size={16}/>Изменить</button></div>
 </Modal>})()}
 {modal?.kind==='delete'&&<Modal title="Удалить запись?" close={close} small><div className="fields"><p>«{modal.item.title}» {isBlock(modal.item)?'исчезнет из варианта «'+plan.title+'».':isMedia(modal.item)?'будет удалён из медиатеки и всех программ. Исходные файлы в библиотеке сохранятся.':'исчезнет из общих заметок.'}</p></div><div className="buttons"><span/><button className="secondary" onClick={close}>Отмена</button><button className="primary red" disabled={busy} onClick={()=>erase(modal.item)}>Удалить</button></div></Modal>}
 {modal?.kind==='settings'&&<Modal title="Настройки события" close={close} small><form onSubmit={ev=>{ev.preventDefault();const f=new FormData(ev.currentTarget);commit({...project,place:String(f.get('place')).trim(),date:String(f.get('date')),main:String(f.get('main'))},'Параметры сохранены',()=>setFocus(''))}}><div className="fields">
 <label>Дата<input required type="date" name="date" defaultValue={project.date}/></label>
 <label>Площадка<input name="place" required maxLength={180} defaultValue={project.place}/></label>
 <label>Основная программа<select name="main" defaultValue={project.main}>{project.plans.map(p=><option key={p.id} value={p.id}>{p.title} · {span(p)}</option>)}</select></label>
 <small>Часы события определяются первым и последним блоками программы. При изменении даты проверьте титры в видеороликах.</small>
 <button type="button" className="secondary" onClick={()=>go('admin')}><ListChecks/>Организация и площадка</button>
 </div><FormButtons busy={busy} close={close}/></form></Modal>}
 {modal?.kind==='plan'&&(()=>{
 const p=modal.plan,exists=project.plans.some(x=>x.id===p.id)
 return <Modal title={exists?'Изменить вариант':'Создать вариант'} close={close} small><form onSubmit={ev=>{ev.preventDefault();const f=new FormData(ev.currentTarget);const next={...p,title:String(f.get('title')).trim(),about:String(f.get('about'))};if(!next.title||project.plans.some(l=>l.id!==p.id&&l.title===next.title)){setFail('Введите уникальное название.');return}commit({...project,plans:upsert(project.plans,next)},exists?'Вариант сохранён':'Копия создана',()=>{if(!exists)promote(next)})}}><div className="fields">
 <label>Название<input name="title" required maxLength={180} defaultValue={p.title}/></label><label>Описание<textarea name="about" rows={5} maxLength={25000} defaultValue={p.about}/></label>
 {!exists&&<small>Тайминг и сценарий блоков скопируются. Медиатека и заметки команды общие для всех вариантов.</small>}
 </div><FormButtons busy={busy} close={close} label={exists?'Сохранить':'Создать'} remove={exists&&project.main!==p.id?()=>showModal({kind:'delplan',plan:p}):undefined}/></form></Modal>})()}
 {modal?.kind==='delplan'&&<Modal title="Удалить вариант?" close={close} small><div className="fields">Вариант «{modal.plan.title}» и его блоки будут удалены. Общие материалы сохранятся.</div><div className="buttons"><span/><button className="secondary" onClick={close}>Отмена</button><button disabled={busy} className="primary red" onClick={()=>commit({...project,plans:project.plans.filter(p=>p.id!==modal.plan.id)},'Вариант удалён',()=>setFocus(''))}>Удалить</button></div></Modal>}
 {modal&&fail&&<Modal title="Не удалось сохранить" close={()=>setFail('')} small><div className="fields">{fail}<button className="secondary" onClick={()=>setFail('')}>Вернуться</button></div></Modal>}
 {toast&&<div className="toast" role="status"><Check size={17}/>{toast}</div>}
 </div>
}
