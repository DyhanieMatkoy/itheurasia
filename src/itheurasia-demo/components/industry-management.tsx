"use client";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Pencil, Plus, Archive, ArchiveRestore } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IndustryIcon } from "@/components/ui/industry-icon";
import { changeIndustry, useIndustries, type CatalogIndustry } from "@/lib/industries";
import { INDUSTRY_LOCALES, type IndustryLocale } from "@/lib/industry-locales";

const emptyNames: CatalogIndustry["names"] = {ru:"",en:"",kk:"",zh:"",uz:"",tg:"",hy:"",be:""};
type Form = {id:string; revision?:number; names:CatalogIndustry["names"]};

export function IndustryManagement() {
  const t = useTranslations("industryManagement");
  const common = useTranslations("common");
  const { industries, industryLabel, loading, error, refresh } = useIndustries();
  const [form, setForm] = useState<Form | null>(null);
  const [archive, setArchive] = useState<CatalogIndustry | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");

  function openForm(value: Form) {
    setNotice("");
    setFailure("");
    setArchive(null);
    setForm(value);
  }

  async function apply(payload: object) {
    setBusy(true);
    setNotice("");
    setFailure("");
    try {
      await changeIndustry(payload);
      setForm(null);
      setArchive(null);
      setNotice(t("saved"));
      refresh();
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      setFailure(t(code === "duplicate" || code === "conflict" || code === "invalid" ? code : "unavailable"));
      if (code === "conflict") {
        setForm(null);
        setArchive(null);
        refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || busy) return;
    void apply(form.revision === undefined
      ? {action:"create", id:form.id, names:form.names}
      : {action:"update", id:form.id, names:form.names, revision:form.revision});
  }

  function changeName(locale: IndustryLocale, value: string) {
    setForm(previous => previous && ({...previous, names:{...previous.names, [locale]:value}}));
  }

  return (
    <Card className="space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-medium">{common("industry")}</h2>
        <Button size="sm" disabled={loading || error || busy} onClick={() => openForm({id:"", names:emptyNames})}>
          <Plus size={14} /> {t("add")}
        </Button>
      </div>
      {loading && <p role="status">{t("loading")}</p>}
      {error && <p role="alert">{t("unavailable")} <Button size="sm" onClick={refresh}>{t("retry")}</Button></p>}
      {notice && <p role="status" className="text-mint">{notice}</p>}
      {failure && <p role="alert" className="text-rose">{failure}</p>}
      {form && (
        <form className="space-y-3 rounded-lg border border-border p-3" onSubmit={save}>
          <h3 className="font-medium">{t(form.revision === undefined ? "add" : "edit")}</h3>
          <label className="block text-sm">
            ID
            <Input required maxLength={80} pattern="[a-z0-9][a-z0-9\-]{0,79}" disabled={form.revision !== undefined || busy}
              value={form.id} onChange={event => setForm({...form, id:event.target.value})} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {INDUSTRY_LOCALES.map(locale => (
              <label key={locale} className="text-sm">
                {common("name")} ({locale.toUpperCase()})
                <Input required maxLength={100} disabled={busy} value={form.names[locale]}
                  onChange={event => changeName(locale, event.target.value)} />
              </label>
            ))}
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>{common("save")}</Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setForm(null)}>{common("cancel")}</Button>
          </div>
        </form>
      )}
      {archive && (
        <div className="space-y-2 rounded-lg border border-border p-3">
          <p>{t("archivePrompt", {name:industryLabel(archive.id)})}</p>
          <div className="flex gap-2">
            <Button size="sm" disabled={busy} onClick={() => void apply({action:"archive", id:archive.id, revision:archive.revision, archived:true})}>
              {t("archive")}
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setArchive(null)}>{common("cancel")}</Button>
          </div>
        </div>
      )}
      {!loading && !error && (
        <ul className="divide-y divide-border">
          {industries.map(item => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="flex items-center gap-2">
                <IndustryIcon industry={item.id} size={16} />
                <div>
                  <span>{industryLabel(item.id)}</span>
                  <span className="ml-2 text-xs text-fg-muted">{item.id}</span>
                </div>
                {item.archived && <Badge>{t("archived")}</Badge>}
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => openForm(item)}>
                  <Pencil size={14} /> {t("edit")}
                </Button>
                {item.archived ? (
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => {
                    setForm(null);
                    void apply({action:"archive", id:item.id, revision:item.revision, archived:false});
                  }}><ArchiveRestore size={14} /> {t("restore")}</Button>
                ) : (
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => {
                    setForm(null);
                    setFailure("");
                    setNotice("");
                    setArchive(item);
                  }}><Archive size={14} /> {t("archive")}</Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
