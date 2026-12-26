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
let chatHistory=[];
$("#chatForm").addEventListener("submit",async e=>{
 e.preventDefault();const text=$("#chatInput").value.trim();if(!text)return;
 $("#chatInput").value="";message(text,"user");
 const send=$("#chatForm button[type=submit]");send.disabled=true;send.textContent="…";
 try{
  const response=await fetch("https://softday.mashakomkova2010.workers.dev/",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:text,history:chatHistory.slice(-12),today:iso(today),selectedDate,events:[...data.tasks.map(t=>({id:t.id,type:t.type||"task",title:t.text,date:t.date,time:t.time||null})),...data.shifts.map(s=>({id:s.id,type:"shift",title:s.name,date:s.date,time:s.startTime||null}))]})});
  const result=await response.json();if(!response.ok)throw new Error(result.error||"Ошибка сервера");
  chatHistory.push({role:"user",content:text},{role:"assistant",content:result.reply||"Готово."});
  let changed=false;
  for(const action of (result.actions||[])){
   if(action.type==="add_event"){
    data.tasks.push({id:Date.now()+Math.random(),text:action.title,date:action.date,time:action.time||"",type:action.category==="school"?"school":"task",note:action.note||"",done:false});changed=true;
   }
   if(action.type==="add_shift"){
    const [sh,sm]=String(action.start_time||"").split(":").map(Number),[eh,em]=String(action.end_time||"").split(":").map(Number);
    const hours=Math.max(0,((eh*60+em)-(sh*60+sm))/60),rate=200;
    data.shifts.push({id:Date.now()+Math.random(),name:action.title||"Рабочая смена",date:action.date,startTime:action.start_time||"",endTime:action.end_time||"",hours,rate,pay:Math.round(hours*rate)});changed=true;
   }
   if(action.type==="delete_event"){
    if(action.kind==="shift")data.shifts=data.shifts.filter(x=>String(x.id)!==String(action.id));
    else data.tasks=data.tasks.filter(x=>String(x.id)!==String(action.id));
    changed=true;
   }
   if(action.type==="update_event"){
    const list=action.kind==="shift"?data.shifts:data.tasks;
    const item=list.find(x=>String(x.id)===String(action.id));
    if(item){if(action.title)item[action.kind==="shift"?"name":"text"]=action.title;if(action.date)item.date=action.date;if(action.time!==undefined)item[action.kind==="shift"?"startTime":"time"]=action.time;if(action.end_time&&action.kind==="shift"){item.endTime=action.end_time;const [a,b]=[item.startTime,item.endTime].map(t=>{const [h,m]=String(t).split(":").map(Number);return h*60+m});item.hours=Math.max(0,(b-a)/60);item.pay=Math.round(item.hours*(item.rate||200));}changed=true;}
   }
  }
  // Локальное выполнение простых команд переименования смены.
  const renameMatch=text.match(/(?:переименуй|переименовать|назови|измени название)\\s+(?:эту\\s+|мою\\s+)?(?:рабочую\\s+)?смену\\s+(?:на\\s+)?(.+?)\\s*$/i)
    || text.match(/(?:смену|смена)\\s+(?:переименуй|назови)\\s+(?:в|на)\\s+(.+?)\\s*$/i);
  if(renameMatch){
    const newName=renameMatch[1].replace(/[.!?]+$/,"").trim();
    if(newName){
      let targetDate=new Date(selectedDate+"T00:00:00");
      if(/завтра/i.test(text))targetDate=new Date(today.getTime()+86400000);
      else if(/послезавтра/i.test(text))targetDate=new Date(today.getTime()+2*86400000);
      else{
        const dayMap={"воскресенье":0,"понедельник":1,"вторник":2,"среду":3,"среда":3,"четверг":4,"пятницу":5,"пятница":5,"субботу":6,"суббота":6};
        const dayName=Object.keys(dayMap).find(day=>text.toLocaleLowerCase("ru-RU").includes(day));
        if(dayName){const delta=(dayMap[dayName]-today.getDay()+7)%7||7;targetDate=new Date(today);targetDate.setDate(today.getDate()+delta);}
      }
      const targetISO=iso(targetDate);
      let targetShift=data.shifts.find(s=>s.date===targetISO);
      if(!targetShift && data.shifts.length===1)targetShift=data.shifts[0];
      if(targetShift){targetShift.name=newName;changed=true;}
      else message("Не нашёл смену на выбранную дату. Открой её день в календаре и повтори команду, например: «Переименуй смену на Саша кофешоп».","assistant");
    }
  }
  // Резервный разбор смены, если сервер вернул только текстовый ответ.
  if(/смена/i.test(text)){
   const m=text.match(/с\s*(\d{1,2})(?::(\d{2}))?\s*(?:до|[-–—])\s*(\d{1,2})(?::(\d{2}))?/i);
   if(m){
    let shiftDate=new Date(today);
    if(/послезавтра/i.test(text))shiftDate.setDate(shiftDate.getDate()+2);
    else if(/завтра/i.test(text))shiftDate.setDate(shiftDate.getDate()+1);
    else{
     const dayMap={"воскресенье":0,"понедельник":1,"вторник":2,"среду":3,"среда":3,"четверг":4,"пятницу":5,"пятница":5,"субботу":6,"суббота":6};
     const dayName=Object.keys(dayMap).find(day=>text.toLocaleLowerCase("ru-RU").includes(day));
     if(dayName){const delta=(dayMap[dayName]-today.getDay()+7)%7||7;shiftDate.setDate(shiftDate.getDate()+delta);}
     else shiftDate=new Date(selectedDate+"T00:00:00");
    }
    const startTime=String(m[1]).padStart(2,"0")+":"+(m[2]||"00");
    const endTime=String(m[3]).padStart(2,"0")+":"+(m[4]||"00");
    const startMinutes=Number(m[1])*60+Number(m[2]||0),endMinutes=Number(m[3])*60+Number(m[4]||0);
    const hours=Math.max(0,(endMinutes-startMinutes)/60);
    const shiftISO=iso(shiftDate);
    const alreadyAdded=data.shifts.some(s=>s.date===shiftISO&&s.startTime===startTime&&s.endTime===endTime);
    if(!alreadyAdded){data.shifts.push({id:Date.now()+Math.random(),name:"Рабочая смена",date:shiftISO,startTime,endTime,hours,rate:200,pay:Math.round(hours*200)});changed=true;}
   }
  }
  if(changed){persist();renderAll();message("Готово, изменения внесены в календарь.","assistant")}
  else message(result.reply||"Готово.","assistant");
 }catch(err){message("Не удалось связаться с ИИ: "+err.message,"assistant")}
 finally{send.disabled=false;send.textContent="↑"}
});
$("#chatInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("#chatForm").requestSubmit()}});
$("#saveSettings").addEventListener("click",()=>{data.goal={name:$("#goalName").value.trim()||"Цель накоплений",amount:Math.max(1,+$("#goalAmount").value||1),saved:Math.max(0,+$("#savedAmount").value||0),date:$("#goalDate").value,savePerShift:Math.max(0,+$("#savePerShift").value||0)};persist();renderSavings();$("#saveSettings").textContent="Сохранено";setTimeout(()=>$("#saveSettings").textContent="Сохранить",1300)});
let edge=null;document.addEventListener("touchstart",e=>{if(e.touches[0].clientX<22)edge=e.touches[0].clientX},{passive:true});document.addEventListener("touchend",e=>{if(edge!==null&&e.changedTouches[0].clientX-edge>55){$("#sidebar").classList.add("open");$("#scrim").classList.add("show")}edge=null},{passive:true});renderAll();