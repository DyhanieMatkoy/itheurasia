"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { companySchema, emptyCompany, type Company } from "@/lib/company";

const endpoint = `${process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH || "/itheurasia-demo"}/api/demo/company`;
const fields = [
  ["name", "Наименование / ФИО"], ["inn", "ИНН"], ["kpp", "КПП"], ["ogrn", "ОГРН"],
  ["legalAddress", "Юридический адрес / адрес регистрации"], ["postalAddress", "Почтовый адрес"],
  ["representativeName", "ФИО представителя"], ["representativePosition", "Должность представителя"],
] as const;

export function CompanyCard() {
  const [company, setCompany] = useState<Company>(emptyCompany);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  async function load() {
    setMessage("");
    try {
      const response = await fetch(endpoint, {cache:"no-store"});
      if (!response.ok) throw new Error();
      const data = await response.json();
      setCompany(data.company || emptyCompany); setReady(true);
    } catch { setMessage("Не удалось загрузить реквизиты. Повторите загрузку."); }
  }
  useEffect(() => { void load(); }, []);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setMessage(""); setErrors({});
    const parsed = companySchema.safeParse(company);
    if (!parsed.success) { setErrors(parsed.error.flatten().fieldErrors); return; }
    setBusy(true);
    try {
      const response = await fetch(endpoint, {method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify(parsed.data)});
      const data = await response.json();
      if (!response.ok) { setErrors(data.fields || {}); throw new Error(); }
      setCompany(data.company); setMessage("Реквизиты сохранены.");
    } catch { setMessage("Не удалось сохранить реквизиты. Повторите попытку."); }
    finally { setBusy(false); }
  }
  return <Card className="p-5 space-y-4">
    <h1 className="text-xl font-semibold">Карточка компании</h1>
    <p className="text-sm text-fg-muted">Заполните все обязательные реквизиты (*). Для физлица КПП и ОГРН не применяются; если вы представляете себя, укажите своё ФИО и «Лично» в должности.</p>
    {!ready ? <Button onClick={load}>Загрузить реквизиты</Button> : <form onSubmit={save} className="space-y-4">
      <div><Label htmlFor="entityType">Юридическое / физическое лицо *</Label>
        <Select id="entityType" value={company.entityType} onChange={event => { setCompany({...company, entityType:event.target.value as Company["entityType"]}); setErrors({}); setMessage(""); }}>
          <option value="legal">Юридическое лицо</option><option value="individual">Физическое лицо</option>
        </Select>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">{fields.map(([key,label]) => {
        const applicable = company.entityType === "legal" || !["kpp","ogrn"].includes(key);
        return <div key={key}><Label htmlFor={`company-${key}`}>{label}{applicable ? " *" : " (не применяется)"}</Label>
          <Input id={`company-${key}`} name={key} required={applicable} disabled={!applicable || busy} maxLength={500} value={applicable ? company[key] : ""}
            aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `error-${key}` : undefined}
            onChange={event => {setCompany({...company,[key]:event.target.value}); setMessage("");}} />
          {errors[key] && <p id={`error-${key}`} className="text-xs text-rose">{errors[key]?.join(" ")}</p>}
        </div>;
      })}</div>
      <Button type="submit" disabled={busy}>{busy ? "Сохранение…" : "Сохранить реквизиты"}</Button>
    </form>}
    {message && <p role="status" className="text-sm">{message}</p>}
  </Card>;
}
