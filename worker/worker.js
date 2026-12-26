const CORS = {
  "Access-Control-Allow-Origin": "https://masqx.github.io",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8"
};

const INSTRUCTIONS = `Ты — Softly, персональный помощник календаря SoftDay.
Понимай русский язык, опечатки и разговорные формулировки.
Твоя задача — добавлять, изменять и удалять события календаря через инструменты.
Всегда используй инструменты для изменений, не утверждай, что событие сохранено без вызова инструмента.
Не додумывай даты, время, длительность и названия. Если дата неоднозначна или время вроде «до 8» допускает 08:00 и 20:00 — задай уточняющий вопрос, не вызывая инструмент.
«Третьим уроком» — это пометка без точного времени; можно сохранить без времени, если дата и название ясны.
Для смены сохраняй время начала и конца. Если конечное время неоднозначно — уточни.
Используй текущую дату, переданную в сообщении, для относительных дат.
Отвечай кратко, по-русски и дружелюбно.`;

const tools = [
  { type: "function", name: "add_event", description: "Добавить событие, урок, задачу или напоминание в календарь.", parameters: { type: "object", properties: {
    title: {type:"string"}, date:{type:"string",description:"Дата YYYY-MM-DD"}, category:{type:"string",enum:["event","school","task"]}, time:{type:"string",description:"Время HH:MM или пустая строка"}, note:{type:"string"}
  }, required:["title","date","category","time"] } },
  { type: "function", name: "add_shift", description: "Добавить рабочую смену в календарь.", parameters: { type:"object", properties:{
    title:{type:"string"}, date:{type:"string"}, start_time:{type:"string",description:"HH:MM"}, end_time:{type:"string",description:"HH:MM"}
  }, required:["title","date","start_time","end_time"] } },
  { type: "function", name: "delete_event", description:"Удалить событие из календаря. Используй только если можешь однозначно определить запись из переданного календаря.", parameters:{type:"object",properties:{id:{type:"string"},kind:{type:"string",enum:["task","shift"]}},required:["id","kind"]}},
  { type: "function", name: "update_event", description:"Изменить существующее событие календаря.", parameters:{type:"object",properties:{id:{type:"string"},kind:{type:"string",enum:["task","shift"]},title:{type:"string"},date:{type:"string"},time:{type:"string"},end_time:{type:"string"}},required:["id","kind"]}}
];

export default {
 async fetch(request, env) {
  const origin = request.headers.get("Origin");
  if (origin && origin !== "https://masqx.github.io") return new Response("Forbidden",{status:403});
  if (request.method === "OPTIONS") return new Response(null,{headers:{...CORS,"Access-Control-Allow-Headers":"Content-Type"}});
  if (request.method !== "POST") return new Response(JSON.stringify({error:"Use POST"}),{status:405,headers:CORS});
  if (!env.YANDEX_API_KEY || !env.YANDEX_FOLDER_ID) return new Response(JSON.stringify({error:"На сервере не настроены Yandex API secrets."}),{status:500,headers:CORS});
  try {
   const body = await request.json();
   const message = String(body.message || "").trim();
   if (!message) return new Response(JSON.stringify({error:"Пустое сообщение"}),{status:400,headers:CORS});
   const calendar = Array.isArray(body.events) ? body.events : [];
   const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
   const input = [
    {role:"system",content:INSTRUCTIONS + "\\nСегодня: " + String(body.today || "") + ". Выбранная дата календаря: " + String(body.selectedDate || "") + ". Текущие записи календаря (JSON): " + JSON.stringify(calendar)},
    ...history.filter(x => ["user","assistant"].includes(x.role)).map(x=>({role:x.role,content:String(x.content)})),
    {role:"user",content:message}
   ];
   const response = await fetch("https://ai.api.cloud.yandex.net/v1/responses",{
    method:"POST",
    headers:{"Authorization":"Bearer "+env.YANDEX_API_KEY,"OpenAI-Project":env.YANDEX_FOLDER_ID,"Content-Type":"application/json"},
    body:JSON.stringify({model:"gpt://"+env.YANDEX_FOLDER_ID+"/"+(env.YANDEX_MODEL||"yandexgpt-5.1"),instructions:INSTRUCTIONS,input,tools,tool_choice:"auto"})
   });
   const result = await response.json();
   if (!response.ok) return new Response(JSON.stringify({error:result.error?.message || result.message || "Ошибка Yandex AI Studio"}),{status:502,headers:CORS});
   const actions = (result.output||[]).filter(x=>x.type==="function_call").map(x=>{
    let args={}; try{args=JSON.parse(x.arguments||"{}")}catch{}
    return {type:x.name,...args};
   });
   const reply = (result.output||[]).filter(x=>x.type==="message").flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\\n") || (actions.length ? "Обрабатываю изменения календаря…" : "Не удалось получить ответ от модели.");
   return new Response(JSON.stringify({reply,actions}),{headers:CORS});
  } catch(e) { return new Response(JSON.stringify({error:e.message||"Ошибка сервера"}),{status:500,headers:CORS}); }
 }
};