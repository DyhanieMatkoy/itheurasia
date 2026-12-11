import { z } from "zod";
import {
  addProject, deleteReviewedLead, listLeads, listProjects, retryLeadMail, reviewLead, setProjectActive,
} from "@/lib/pilot-db";
import { basePath, boundedBody, sameOrigin, sameSecret } from "@/lib/pilot-request";

const operatorPath = `${basePath}/operator`;
const headers = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "same-origin",
};

function requireOperator(request: Request) {
  const expected = process.env.PILOT_OPERATOR_PASSWORD;
  if (!expected) return new Response("Кабинет временно недоступен", { status: 503, headers });
  const auth = request.headers.get("authorization") || "";
  const decoded = /^Basic [A-Za-z0-9+/=]{1,2048}$/i.test(auth)
    ? Buffer.from(auth.slice(6), "base64").toString("utf8") : "";
  if (sameSecret(decoded, `operator:${expected}`)) return null;
  return new Response("Требуется вход", { status: 401, headers: {
    ...headers, "WWW-Authenticate": 'Basic realm="ITHEurasia operator", charset="UTF-8"',
  } });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));
}

function button(action: string, id: string, label: string) {
  return `<form method="post" action="${operatorPath}">
    <input type="hidden" name="id" value="${escapeHtml(id)}">
    <button name="action" value="${action}">${label}</button></form>`;
}

export async function GET(request: Request) {
  const denied = requireOperator(request);
  if (denied) return denied;
  const query = new URL(request.url).searchParams;
  const requested = Number(query.get("page") || 1);
  const page = Number.isSafeInteger(requested) && requested > 0 && requested <= 100_000 ? requested : 1;
  const leads = listLeads(page);
  const projects = listProjects(true);
  const mailEnabled = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_TO);
  const mailStatus = { pending: "В очереди", sent: "SMTP принял", failed: "Ошибка доставки" };
  const dates = new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Astrakhan" });

  return new Response(`<!doctype html>
  <html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Заявки ITHEurasia</title><style>
    body{font:16px/1.5 system-ui,sans-serif;background:#f5f4ed;color:#17241d;margin:0}
    main{max-width:66rem;padding:clamp(1rem,4vw,2rem);margin:auto} h1,h2,h3{line-height:1.2;letter-spacing:-.03em}
    h1{font-size:clamp(2rem,4vw,3rem)}
    a{color:#153d30;text-underline-offset:.2em}
    article{border-top:1px solid #d7dcd1;padding:1rem 0}
    section{margin-top:2rem;padding:1.25rem;background:#fcfbf6;border:1px solid #d7dcd1}
    section form:first-of-type{margin-bottom:1rem}
    .row{display:flex;gap:.75rem;align-items:center;justify-content:space-between;flex-wrap:wrap}
    .meta{color:#526055;overflow-wrap:anywhere} .message{white-space:pre-wrap;overflow-wrap:anywhere}
    label{display:grid;gap:.25rem;margin:.5rem 0} input,textarea,button{font:inherit;padding:.55rem .75rem;border-radius:4px}
    input,textarea{background:white;color:#17241d;border:1px solid #a4afa3}
    button{background:#153d30;color:white;border:1px solid #153d30;cursor:pointer;font-size:.875rem}
    button:hover{background:#0e2e24}
    :focus-visible{outline:2px solid #153d30;outline-offset:3px}
    nav{display:flex;gap:1rem}
  </style></head><body><main>
  <div class="row"><h1>Заявки ITHEurasia</h1><a href="${basePath}/">На сайт</a></div>
  <p class="meta">${mailEnabled ? "Уведомления SMTP включены." : "SMTP не настроен. Новые заявки доступны здесь."}</p>
  ${leads.slice(0, 50).map((lead) => `<article>
    <div class="row"><h3>${escapeHtml(lead.project_title)}</h3><span>${lead.reviewed ? "Обработана" : "Новая"}</span></div>
    <p><strong>${escapeHtml(lead.name)}</strong> · ${escapeHtml(lead.contact)}</p>
    ${lead.message ? `<p class="message">${escapeHtml(lead.message)}</p>` : ""}
    <p class="meta">${dates.format(lead.created_at)} · ${escapeHtml(lead.id)}${mailEnabled ? ` · ${mailStatus[lead.mail_status]}` : ""}</p>
    <div class="row">${lead.reviewed
      ? button("delete-lead", lead.id, "Удалить обработанную заявку")
      : button("review-lead", lead.id, "Отметить обработанной")}
    ${mailEnabled && lead.mail_status === "failed" ? button("retry-mail", lead.id, "Повторить отправку") : ""}</div>
  </article>`).join("") || "<p>Заявок на этой странице нет.</p>"}
  <nav aria-label="Страницы заявок">
    ${page > 1 ? `<a href="?page=${page - 1}">Предыдущая</a>` : ""}
    ${leads.length > 50 ? `<a href="?page=${page + 1}">Следующая</a>` : ""}
  </nav>
  <section><h2>Каталог</h2>
    <form method="post" action="${operatorPath}">
      <label>Название <input name="title" required minlength="2" maxlength="160"></label>
      <label>Описание <textarea name="summary" required minlength="10" maxlength="2000" rows="4"></textarea></label>
      <button name="action" value="add-project">Опубликовать проект</button>
    </form>
    ${projects.map((project) => `<article class="row">
      <span>${escapeHtml(project.title)}${project.example ? " · пример" : ""}${project.active ? "" : " · скрыт"}</span>
      ${button(project.active ? "hide-project" : "show-project", project.id, project.active ? "Скрыть" : "Показать")}
    </article>`).join("")}
  </section>
  </main></body></html>`, { headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } });
}

const projectFields = z.object({ title: z.string().trim().min(2).max(160), summary: z.string().trim().min(10).max(2000) });
const idFormat = /^[a-z0-9-]{1,60}$/;

export async function POST(request: Request) {
  const denied = requireOperator(request);
  if (denied) return denied;
  if (!sameOrigin(request)) return new Response("Действие отклонено", { headers, status: 403 });
  if (!/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(request.headers.get("content-type") || "")) {
    return new Response("Недопустимый формат", { headers, status: 415 });
  }
  let form: URLSearchParams;
  try {
    form = new URLSearchParams(await boundedBody(request, 32_768));
  } catch {
    return new Response("Не удалось прочитать форму", { headers, status: 400 });
  }
  const id = form.get("id") || "";
  const action = form.get("action");
  if (action === "add-project") {
    const project = projectFields.safeParse({ title: form.get("title"), summary: form.get("summary") });
    if (!project.success) return new Response("Проверьте название и описание проекта", { headers, status: 400 });
    addProject(project.data.title, project.data.summary);
  } else if (idFormat.test(id)) {
    switch (action) {
      case "review-lead": reviewLead(id); break;
      case "delete-lead": deleteReviewedLead(id); break;
      case "retry-mail": retryLeadMail(id); break;
      case "hide-project": setProjectActive(id, false); break;
      case "show-project": setProjectActive(id, true); break;
      default: return new Response("Неизвестное действие", { headers, status: 400 });
    }
  } else {
    return new Response("Недопустимый идентификатор", { headers, status: 400 });
  }
  return new Response(null, { status: 303, headers: { ...headers, Location: operatorPath } });
}
