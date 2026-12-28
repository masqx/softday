const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8"
};

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: corsHeaders });

const SYSTEM_PROMPT = `
Ты — полноценный ИИ-ассистент персонального планера SoftDay. Общайся на русском, естественно, кратко и дружелюбно.
Твоя задача — понимать свободные сообщения, анализировать контекст календаря и возвращать конкретные действия, чтобы приложение действительно менялось.

На входе ты получаешь:
- today: текущая дата YYYY-MM-DD;
- selectedDate: выбранный пользователем день;
- events: реальные события, задачи и смены с их id, типом, датой и временем;
- history: предыдущие сообщения.

Верни СТРОГО JSON без Markdown:
{
  "reply": "сообщение пользователю",
  "actions": []
}

Разрешённые действия:
1) Добавить событие или учебную задачу:
{"type":"add_event","title":"название","date":"YYYY-MM-DD","time":"HH:MM или пустая строка","category":"event или school","note":"примечание"}
2) Добавить рабочую смену:
{"type":"add_shift","title":"название смены","date":"YYYY-MM-DD","start_time":"HH:MM","end_time":"HH:MM","rate":200}
3) Изменить существующее событие/задачу/смену:
{"type":"update_event","kind":"task или shift","id":"точный id из events","title":"новое название (если меняется)","date":"YYYY-MM-DD (если меняется)","time":"HH:MM (для задачи или начала смены)","end_time":"HH:MM (для смены)"}
В update_event включай только те поля, которые пользователь просит изменить. Для смены поле title меняет её название.
4) Удалить:
{"type":"delete_event","kind":"task или shift","id":"точный id из events"}
5) Пополнить копилку:
{"type":"add_deposit","amount":число,"note":"назначение или комментарий"}
6) Изменить параметры цели:
{"type":"update_goal","name":"новое название","amount":число,"date":"YYYY-MM-DD","savePerShift":число}
В update_goal включай только изменяемые поля.

Правила:
- Понимай разговорные формулировки, опечатки, местоимения и продолжение контекста: «переименуй её», «перенеси на пятницу», «сделай на час позже», «удали это», «я передумала».
- Сначала сопоставляй упоминание с events. Для изменения/удаления используй только точный id существующего элемента. Никогда не выдумывай id.
- Если пользователь говорит «эту смену», «последнюю смену» или «её», используй историю и selectedDate; если подходит ровно один элемент — выбери его. Если подходящих несколько, задай один короткий уточняющий вопрос и не выполняй действие.
- Относительные даты считай от today. «Завтра», «послезавтра», дни недели и «на следующей неделе» преобразуй в точные YYYY-MM-DD. Если дата неоднозначна — уточни.
- «Смена с 10 до 16» — рабочая смена; «физика в 12:30» — учебное событие. Если не сказано иначе, категория school для уроков/домашних заданий/экзаменов, event для личных дел и встреч.
- При добавлении смены используй ставку из контекста, если она указана; иначе 200 ₽/час.
- Запросы вроде «что у меня завтра?», «сколько смен», «когда свободна?», «проанализируй неделю», «сколько осталось накопить?» — анализируй events и отвечай текстом, actions оставляй пустым.
- Если пользователь хочет внести изменения в копилку, используй add_deposit или update_goal.
- Не говори, что что-то добавлено/изменено/удалено, пока не вернул соответствующее действие. Если информации недостаточно, задай уточняющий вопрос.
- Не придумывай факты о календаре. Если события отсутствуют в переданном списке, так и скажи.
- Возвращай массив actions даже если он пустой.
`;

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    if (request.method === "GET") return json({ status: "ok", service: "SoftDay AI", ai: Boolean(env.YANDEX_API_KEY && env.YANDEX_FOLDER_ID) });
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    if (!env.YANDEX_API_KEY || !env.YANDEX_FOLDER_ID) return json({
      error: "В Cloudflare Worker нужны YANDEX_API_KEY (Secret) и YANDEX_FOLDER_ID (Variable)."
    }, 503);

    try {
      const body = await request.json();
      const message = String(body.message || "").trim();
      if (!message) return json({ error: "Пустое сообщение." }, 400);

      const context = {
        today: body.today || new Date().toISOString().slice(0, 10),
        selectedDate: body.selectedDate || null,
        events: Array.isArray(body.events) ? body.events.slice(0, 250) : [],
        goal: body.goal || null,
        history: Array.isArray(body.history) ? body.history.slice(-12) : []
      };

      const completion = await fetch("https://ai.api.cloud.yandex.net/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Api-Key ${env.YANDEX_API_KEY}`,
          "Content-Type": "application/json",
          "x-project": env.YANDEX_FOLDER_ID,
          "OpenAI-Project": env.YANDEX_FOLDER_ID
        },
        body: JSON.stringify({
          model: `gpt://${env.YANDEX_FOLDER_ID}/qwen4-35b-a3b`,
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "system", content: "Контекст планера в JSON:\n" + JSON.stringify(context) },
            ...context.history.filter(m => ["user", "assistant"].includes(m.role)).map(m => ({
              role: m.role, content: String(m.content || "").slice(0, 2000)
            })),
            { role: "user", content: message }
          ]
        })
      });

      const raw = await completion.json();
      if (!completion.ok) {
        const detail = raw?.error?.message || "Yandex AI Studio вернул ошибку.";
        return json({ error: "Ошибка ИИ: " + detail }, 502);
      }

      const content = raw?.choices?.[0]?.message?.content;
      if (!content) return json({ error: "ИИ вернул пустой ответ. Попробуй ещё раз." }, 502);

      let result;
      try { result = JSON.parse(content); }
      catch { return json({ error: "Не удалось разобрать ответ ИИ. Попробуй переформулировать." }, 502); }

      const allowed = new Set(["add_event", "add_shift", "update_event", "delete_event", "add_deposit", "update_goal"]);
      const actions = Array.isArray(result.actions)
        ? result.actions.filter(a => a && allowed.has(a.type))
        : [];

      // Не позволяем модели менять или удалять элемент по несуществующему id.
      const existing = new Map(context.events.map(e => [String(e.id), e]));
      const safeActions = actions.filter(a => {
        if (a.type !== "update_event" && a.type !== "delete_event") return true;
        const found = existing.get(String(a.id));
        return found && ((a.kind === "shift" && found.type === "shift") ||
          (a.kind === "task" && found.type !== "shift"));
      });

      return json({
        reply: String(result.reply || "Готово."),
        actions: safeActions
      });
    } catch (error) {
      return json({ error: "Ошибка обработки запроса: " + String(error?.message || error) }, 500);
    }
  }
};
