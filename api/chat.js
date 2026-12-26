const SYSTEM_PROMPT = `Ты — встроенный ИИ-планировщик SoftDay. Общайся по-русски, коротко, естественно и дружелюбно. Пользователь пишет обычным языком о школе, уроках, домашних заданиях, работе, сменах, встречах, событиях и личных делах. Твоя задача — понять смысл, даты и время и вернуть конкретные действия для календаря.
Сегодняшняя дата и выбранный день передаются отдельно. Относительные даты ("завтра", "в эту пятницу", "через неделю") вычисляй относительно сегодняшней даты. Если дата неоднозначна или неизвестно, какую именно запись изменить/удалить, НЕ создавай действие: задай один короткий уточняющий вопрос.
Создавай add_task для учёбы, событий и личных дел; category="school" для школы/учёбы, иначе "event". Создавай add_shift для рабочих смен. При редактировании сначала удали старую запись по её id, затем добавь исправленную, только если однозначно понял нужную запись. Для удаления используй id из списка существующих событий. Не придумывай точные часы, если их не назвали. Для смены вычисляй длительность из интервала, если он указан; если нет — hours=null. Не выдумывай название места или предмета. В ответе ясно перечисли, что добавлено/изменено/удалено. Если сообщение просто разговорное или вопрос — actions оставь пустым и ответь как обычный помощник.`;
const schema={type:"object",additionalProperties:false,properties:{reply:{type:"string"},actions:{type:"array",items:{type:"object",additionalProperties:false,properties:{type:{type:"string",enum:["add_task","add_shift","delete_task","delete_shift"]},id:{type:["string","null"]},title:{type:["string","null"]},date:{type:["string","null"]},time:{type:["string","null"]},start_time:{type:["string","null"]},hours:{type:["number","null"]},category:{type:["string","null"],enum:["school","event",null]}},required:["type","id","title","date","time","start_time","hours","category"]}}},required:["reply","actions"]};
export default async function handler(req,res){
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"Method not allowed"})}
 if(!process.env.OPENAI_API_KEY)return res.status(503).json({error:"ИИ ещё не подключён: на сервере не задан OPENAI_API_KEY."});
 try{
  const body=req.body||{},message=String(body.message||"").slice(0,3000);
  if(!message.trim())return res.status(400).json({error:"Пустое сообщение"});
  const context={today:body.today||new Date().toISOString().slice(0,10),selectedDate:body.selectedDate||null,events:Array.isArray(body.events)?body.events.slice(0,200):[]};
  const history=Array.isArray(body.history)?body.history.slice(-12).map(m=>({role:m.role==="assistant"?"assistant":"user",content:String(m.content||"").slice(0,1500)})):[];
  const input=[{role:"developer",content:SYSTEM_PROMPT+"\nКонтекст календаря пользователя (JSON): "+JSON.stringify(context)},...history,{role:"user",content:message}];
  const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":"Bearer "+process.env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:process.env.OPENAI_MODEL||"gpt-6.3-astra",input,text:{format:{type:"json_schema",name:"softday_calendar_actions",strict:true,schema}}})});
  const payload=await r.json();if(!r.ok){console.error("OpenAI API error",payload);return res.status(502).json({error:"Ошибка обращения к ИИ. Проверьте API-ключ и доступ к модели."})}
  const out=(payload.output||[]).flatMap(x=>x.content||[]).find(x=>x.type==="output_text")?.text;
  if(!out)throw new Error("Empty model response");
  const parsed=JSON.parse(out);
  const validActions=(parsed.actions||[]).filter(a=>["add_task","add_shift","delete_task","delete_shift"].includes(a.type));
  return res.status(200).json({reply:parsed.reply||"Готово.",actions:validActions});
 }catch(e){console.error(e);return res.status(500).json({error:"Не получилось обработать сообщение. Попробуй ещё раз."})}
}