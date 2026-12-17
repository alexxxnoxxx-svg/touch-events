import {z} from 'zod/v4'
export const sections = {
  story:'Сценарий', host:'Ведущий', sabrage:'Сабраж Шоу', band:'Кавер-группа',
  dj:'DJ-хедлайнер', laser:'Лазерное шоу', games:'Интерактивы', wall:'3D-стена', admin:'Организация'
}
export type Section=keyof typeof sections
export const states=['Согласовано','В работе','Требует решения'] as const
export const rooms=['Акрил','Лазер','Оба зала'] as const
export const topics=['Тизер','3D-стена','Перебивка','Референс','Документ','Видео'] as const
export const kinds=['greet','sun','film','food','mic','theatre','dice','guitar','prize','friends','cake','move','laser','dj','night','rise','music'] as const
const id=z.string().regex(/^[\w-]{1,100}$/)
const short=z.string().max(180)
const title=short.trim().min(1)
const long=z.string().max(25000)
const time=z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
const url=z.union([z.literal(''),z.url({protocol:/^https?$/}).max(3000)])
const basic = z.object({id,title,status:z.int().min(0).max(2),body:long})
const note = basic.extend({section:z.enum(sectionsKeys()),owner:short,url})
function sectionsKeys(){return Object.keys(sections) as Section[]}
const block=basic.extend({start:time,end:time,room:z.int().min(0).max(2),kind:z.enum(kinds),about:z.string().max(400),owner:short,section:z.enum(sectionsKeys()),materials:z.array(id)})
const media=basic.extend({topic:z.enum(topics),url,meta:short,asset:id.optional(),upload:z.object({key:id,name:z.string().max(300),type:short}).optional()})
const plan=z.object({id,title,about:long,blocks:z.array(block)})
export const schema=z.object({
  date:z.iso.date(),place:title,main:id,plans:z.array(plan).min(1), notes:z.array(note), media:z.array(media)
}).refine(data=>data.plans.some(p=>p.id===data.main))
export type Note=z.infer<typeof note>
export type Block=z.infer<typeof block>
export type Media=z.infer<typeof media>
export type Plan=z.infer<typeof plan>
export type Project=z.infer<typeof schema>
export function seconds(t:string){
  const [h,m,s=0]=t.split(':').map(Number)
  return ((h<12?h+24:h)*60+m)*60+s
}
export function hhmm(t:string){return t.replace(/^(\d\d:\d\d):00$/,'$1')}
export function duration(b:Block){
  const d=(seconds(b.end)-seconds(b.start)+86400)%86400
  return [d>=60?Math.floor(d/60)+' мин':'',d%60?d%60+' сек':''].filter(Boolean).join(' ')
}
export function timeline(p:Plan){return [...p.blocks].sort((a,b)=>seconds(a.start)-seconds(b.start))}
export function span(p:Plan){
  const a=timeline(p)
  if(!a.length)return 'Без блоков'
  return hhmm(a[0].start)+' – '+hhmm(a.reduce((max,b)=>seconds(b.end)>seconds(max)?b.end:max,a[0].end))
}
export function overlaps(plan:Plan,b:Block){
 const valid=/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/
 if(!valid.test(b.start)||!valid.test(b.end)||seconds(b.end)<=seconds(b.start))return []
 return plan.blocks.filter(x=>x.id!==b.id&&(x.room===b.room||x.room===2||b.room===2)&&seconds(b.start)<seconds(x.end)&&seconds(x.start)<seconds(b.end))
}
