const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],STORE="softday-prototype-v1",today=new Date();today.setHours(0,0,0,0);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`,fmt=n=>new Intl.NumberFormat("ru-RU",{maximumFractionDigits:0}).format(Math.round(Number(n)||0))+" ₽",months=["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"],weekdays=["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"];
const defaults=()=>({tasks:[],shifts:[],shiftTypes:[],goal:{name:"Цель накоплений",amount:100000,saved:0,date:"2027-05-15",savePerShift:250}});
function load(){try{const d=JSON.parse(localStorage.getItem(STORE))||defaults();return {...defaults(),...d,tasks:d.tasks||[],shifts:d.shifts||[],goal:{...defaults().goal,...d.goal}}}catch{return defaults()}}
let data=load(),viewDate=new Date(today.getFullYear(),today.getMonth(),1),selectedDate=iso(today);
const safe=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),persist=()=>localStorage.setItem(STORE,JSON.stringify(data)),dateLabel=d=>new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"long",weekday:"long"}).format(d);
function time12(t){if(!t)return "";let[h,m]=t.split(":").map(Number);return `${h%12||12}:${String(m).padStart(2,"0")} ${h>=12?"PM":"AM"}`}
function renderCalendar(){$("#monthLabel").textContent=months[viewDate.getMonth()]+" "+viewDate.getFullYear();const first=new Date(viewDate.getFullYear(),viewDate.getMonth(),1),start=new Date(first);start.setDate(first.getDate()-(first.getDay()+6)%7);const grid=$("#calendarGrid");grid.innerHTML="";for(let i=0;i<42;i++){const d=new Date(start);d.setDate(start.getDate()+i);const key=iso(d),inMonth=d.getMonth()===viewDate.getMonth(),entries=[...data.tasks.filter(t=>t.date===key).map(t=>({title:t.text,time:t.time||"",kind:t.type==="school"?"school":"event"})),...data.shifts.filter(s=>s.date===key).map(s=>({title:s.name||"Смена",time:s.startTime||"",kind:"shift"}))].sort((a,b)=>(a.time||"").localeCompare(b.time||""));const cell=document.createElement("button");cell.type="button";cell.className="calendar-cell"+(!inMonth?" muted":"")+(key===selectedDate?" selected":"")+(key===iso(today)?" today":"");cell.innerHTML=`<span class="calendar-day-number">${d.getDate()}</span><span class="calendar-items">${entries.slice(0,2).map(x=>`<span class="calendar-chip ${x.kind}"><span class="calendar-chip-title">${safe(x.title)}</span>${x.time?`<span class="calendar-chip-time">${time12(x.time)}</span>`:""}</span>`).join("")}${entries.length>2?`<span class="calendar-more">+${entries.length-2}</span>`:""}</span>`;cell.addEventListener("click",()=>{selectedDate=key;if(!inMonth)viewDate=new Date(d.getFullYear(),d.getMonth(),1);renderAll()});grid.appendChild(cell)}}
function renderDay(){const d=new Date(selectedDate+"T12:00:00");$("#selectedDateLabel").textContent=selectedDate===iso(today)?"Сегодня":dateLabel(d);const tasks=data.tasks.filter(t=>t.date===selectedDate),shifts=data.shifts.filter(s=>s.date===selectedDate),rows=[...tasks.map(t=>({id:t.id,title:t.text,sub:(t.type==="school"?"Учёба":"Событие")+(t.time?" · "+time12(t.time):""),type:"task"})),...shifts.map(s=>({id:s.id,title:s.name||"Смена",sub:`${s.startTime?time12(s.startTime)+" · ":""}${s.hours} ч · ${fmt(s.pay)}`,type:"shift"}))];$("#dayTasks").innerHTML=rows.length?rows.map(r=>`<div class="day-item"><span class="day-item-dot ${r.type}"></span><span class="day-item-copy"><strong>${safe(r.title)}</strong><small>${safe(r.sub)}</small></span><button data-remove="${r.type}:${r.id}">×</button></div>`).join(""):'<div class="empty-state">На этот день ничего не запланировано.</div>';$$("[data-remove]").forEach(b=>b.addEventListener("click",()=>{const[type,id]=b.dataset.remove.split(":");if(type==="task")data.tasks=data.tasks.filter(x=>x.id!==+id);else data.shifts=data.shifts.filter(x=>x.id!==+id);persist();renderAll()}))}
function renderSavings(){const g=data.goal,a=Math.max(1,+g.amount||1),s=Math.max(0,+g.saved||0),left=Math.max(0,a-s),pct=Math.min(100,Math.round(s/a*100));$("#goalTitle").textContent=g.name;$("#savedBig").textContent=fmt(s);$("#goalBig").textContent=fmt(a);$("#progressFill").style.width=pct+"%";$("#progressText").textContent=pct+"% накоплено";$("#leftText").textContent="Осталось "+fmt(left);$("#goalName").value=g.name;$("#goalAmount").value=g.amount;$("#savedAmount").value=g.saved;$("#goalDate").value=g.date;$("#savePerShift").value=g.savePerShift;const weeks=Math.max(1,Math.ceil((new Date((g.date||iso(today))+"T23:59:59")-today)/604800000)),weekly=Math.ceil(left/weeks);$("#weeklySave").textContent=fmt(weekly);$("#weeklyShifts").textContent=+g.savePerShift>0?Math.ceil(weekly/g.savePerShift)+" смен":"—"}
function renderAll(){renderCalendar();renderDay();renderSavings();$("#topDate").textContent=new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"short",weekday:"short"}).format(today)}
function switchPage(n){$$(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+n));$$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===n));closeMenu();window.scrollTo({top:0,behavior:"smooth"})}function closeMenu(){$("#sidebar").classList.remove("open");$("#scrim").classList.remove("show")}
$$(".nav-item").forEach(b=>b.addEventListener("click",()=>switchPage(b.dataset.page)));$("#menuToggle").addEventListener("click",()=>{$("#sidebar").classList.toggle("open");$("#scrim").classList.toggle("show")});$("#scrim").addEventListener("click",closeMenu);$("#prevMonth").addEventListener("click",()=>{viewDate.setMonth(viewDate.getMonth()-1);renderCalendar()});$("#nextMonth").addEventListener("click",()=>{viewDate.setMonth(viewDate.getMonth()+1);renderCalendar()});$("#askAssistant").addEventListener("click",()=>{switchPage("chat");$("#chatInput").focus()});
function message(text,who){const w=document.createElement("div");w.className="chat-message "+who;w.innerHTML=`<div class="message-bubble">${safe(text).replace(/\n/g,"<br>")}</div>`;$("#chatMessages").appendChild(w);$("#chatMessages").scrollTop=$("#chatMessages").scrollHeight}
let chatHistory=[];try{chatHistory=JSON.parse(localStorage.getItem("softday-chat-history")||"[]")}catch{chatHistory=[]}
$("#chatForm").addEventListener("submit",async e=>{
 e.preventDefault();const text=$("#chatInput").value.trim();if(!text)return;
 $("#chatInput").value="";message(text,"user");
 const send=$("#chatForm button[type=submit]");send.disabled=true;send.textContent="…";
 try{
  const response=await fetch("https://softday.mashakomkova2010.workers.dev/",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:text,history:chatHistory.slice(-12),today:iso(today),selectedDate,events:[...data.tasks.map(t=>({id:t.id,type:t.type||"task",title:t.text,date:t.date,time:t.time||null,note:t.note||"",done:!!t.done})),...data.shifts.map(s=>({id:s.id,type:"shift",title:s.name,date:s.date,time:s.startTime||null,end_time:s.endTime||null,hours:s.hours||0,rate:s.rate||200,pay:s.pay||0}))],goal:data.goal})});
  const result=await response.json();if(!response.ok)throw new Error(result.error||"Ошибка сервера");
  chatHistory.push({role:"user",content:text},{role:"assistant",content:result.reply||"Готово."});chatHistory=chatHistory.slice(-24);localStorage.setItem("softday-chat-history",JSON.stringify(chatHistory));
  let changed=false;
  for(const action of (result.actions||[])){
   if(action.type==="add_event"){
    data.tasks.push({id:Date.now()+Math.random(),text:action.title||"Новое событие",date:action.date||selectedDate,time:action.time||"",type:action.category==="school"?"school":"task",note:action.note||"",done:false});changed=true;
   }
   if(action.type==="add_shift"){
    const startTime=action.start_time||"09:00",endTime=action.end_time||"18:00";
    const mins=t=>{const [h,m]=String(t).split(":").map(Number);return h*60+(m||0)};
    const hours=Math.max(0,(mins(endTime)-mins(startTime))/60),rate=Number(action.rate)||200;
    data.shifts.push({id:Date.now()+Math.random(),name:action.title||"Рабочая смена",date:action.date||selectedDate,startTime,endTime,hours,rate,pay:Math.round(hours*rate)});changed=true;
   }
   if(action.type==="delete_event"){
    if(action.kind==="shift")data.shifts=data.shifts.filter(x=>String(x.id)!==String(action.id));
    else data.tasks=data.tasks.filter(x=>String(x.id)!==String(action.id));
    changed=true;
   }
   if(action.type==="update_event"){
    const list=action.kind==="shift"?data.shifts:data.tasks;
    const item=list.find(x=>String(x.id)===String(action.id));
    if(item){
     if(action.title!==undefined&&action.title)item[action.kind==="shift"?"name":"text"]=action.title;
     if(action.date)item.date=action.date;
     if(action.time!==undefined)item[action.kind==="shift"?"startTime":"time"]=action.time;
     if(action.kind==="shift"&&action.end_time){
      item.endTime=action.end_time;
      const mins=t=>{const [h,m]=String(t||"00:00").split(":").map(Number);return h*60+(m||0)};
      item.hours=Math.max(0,(mins(item.endTime)-mins(item.startTime))/60);item.pay=Math.round(item.hours*(item.rate||200));
     }
     changed=true;
    }
   }
   if(action.type==="add_deposit"){
    const amount=Number(action.amount);
    if(amount>0){data.goal.saved=Math.max(0,Number(data.goal.saved)||0)+amount;changed=true;}
   }
   if(action.type==="update_goal"){
    if(action.name!==undefined)data.goal.name=String(action.name);
    if(action.amount!==undefined)data.goal.amount=Math.max(1,Number(action.amount)||1);
    if(action.date!==undefined)data.goal.date=String(action.date);
    if(action.savePerShift!==undefined)data.goal.savePerShift=Math.max(0,Number(action.savePerShift)||0);
    changed=true;
   }
  }
  if(changed){persist();renderAll();message(result.reply||"Готово, изменения внесены.","assistant")}
  else message(result.reply||"Готово.","assistant");
 }catch(err){message("Не удалось связаться с ИИ: "+err.message,"assistant")}
 finally{send.disabled=false;send.textContent="↑"}
});
$("#chatInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("#chatForm").requestSubmit()}});
$("#saveSettings").addEventListener("click",()=>{data.goal={name:$("#goalName").value.trim()||"Цель накоплений",amount:Math.max(1,+$("#goalAmount").value||1),saved:Math.max(0,+$("#savedAmount").value||0),date:$("#goalDate").value,savePerShift:Math.max(0,+$("#savePerShift").value||0)};persist();renderSavings();$("#saveSettings").textContent="Сохранено";setTimeout(()=>$("#saveSettings").textContent="Сохранить",1300)});
let edge=null;document.addEventListener("touchstart",e=>{if(e.touches[0].clientX<22)edge=e.touches[0].clientX},{passive:true});document.addEventListener("touchend",e=>{if(edge!==null&&e.changedTouches[0].clientX-edge>55){$("#sidebar").classList.add("open");$("#scrim").classList.add("show")}edge=null},{passive:true});renderAll();