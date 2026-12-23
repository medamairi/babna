"use client";

import { useState, useTransition } from "react";
import { changePassword } from "@/lib/actions/auth";
import { deleteAccount, exportMyData, updateProfile } from "@/lib/actions/profile";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

const input = "field";

interface Props {
  locale: Locale;
  email: string;
  initial: { fullName: string; phone: string; locale: Locale };
  t: Dictionary["account"]["profile"];
}

export function ProfileForm({ locale, email, initial, t }: Props) {
  const [values, setValues] = useState(initial);
  const [status, setStatus] = useState<"" | "saved" | "error">("");
  const [confirm, setConfirm] = useState("");
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<"" | "saved" | "error">("");
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const res = await updateProfile(values);
      setStatus(res.ok ? "saved" : "error");
    });

  const savePassword = () =>
    start(async () => {
      const res = await changePassword(password);
      setPasswordStatus(res.ok ? "saved" : "error");
      if (res.ok) setPassword("");
    });

  const download = () =>
    start(async () => {
      const res = await exportMyData();
      if (!res.ok) return setStatus("error");
      const url = URL.createObjectURL(new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: "babna-mes-donnees.json" });
      a.click();
      URL.revokeObjectURL(url);
    });

  return (
    <div className="max-w-lg space-y-10">
      <form action={save} className="space-y-4">
        <p className="text-sm text-nuit/60" dir="ltr">
          {email}
        </p>
        <label className="block text-sm font-medium">
          {t.name}
          <input
            className={input}
            maxLength={120}
            value={values.fullName}
            onChange={(e) => setValues({ ...values, fullName: e.target.value })}
          />
        </label>
        <label className="block text-sm font-medium">
          {t.phone}
          <input
            type="tel"
            dir="ltr"
            className={input}
            value={values.phone}
            onChange={(e) => setValues({ ...values, phone: e.target.value })}
          />
        </label>
        <label className="block text-sm font-medium">
          {t.language}
          <select
            className={input}
            value={values.locale}
            onChange={(e) => setValues({ ...values, locale: e.target.value as Locale })}
          >
            <option value="fr">Français</option>
            <option value="ar">العربية</option>
          </select>
        </label>
        <div className="flex items-center gap-4">
          <button disabled={pending} className="btn btn-primary disabled:opacity-60">
            {t.save}
          </button>
          {status === "saved" && (
            <span role="status" className="text-sm text-nuit/70">
              {t.saved}
            </span>
          )}
        </div>
      </form>

      <form action={savePassword} id="mot-de-passe" className="scroll-mt-28 space-y-3">
        <h2 className="font-medium">{t.passwordTitle}</h2>
        <p className="text-sm text-nuit/70">{t.passwordLead}</p>
        <label className="block text-sm font-medium">
          {t.newPassword}
          <input
            type="password"
            dir="ltr"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            className={input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <div className="flex items-center gap-4">
          <button disabled={pending} className="btn btn-quiet disabled:opacity-60">
            {t.passwordSave}
          </button>
          {passwordStatus && (
            <span role="status" className={`text-sm ${passwordStatus === "saved" ? "text-nuit/70" : "text-red-700"}`}>
              {passwordStatus === "saved" ? t.passwordSaved : t.passwordError}
            </span>
          )}
        </div>
      </form>

      <button type="button" onClick={download} className="text-sm font-medium text-bleu underline">
        {t.export}
      </button>

      <form
        action={() =>
          start(async () => {
            setDeleteFailed(false);
            const res = await deleteAccount(locale, confirm); // leaves the page when it works
            if (res && !res.ok) setDeleteFailed(true);
          })
        }
        className="space-y-3 rounded-2xl border border-red-200 bg-red-50 p-5"
      >
        <h2 className="font-medium text-red-900">{t.deleteTitle}</h2>
        <p className="text-sm text-red-900/80">{t.deleteText}</p>
        <input
          aria-label={t.deleteTitle}
          className={input}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        <button
          disabled={pending || !["SUPPRIMER", "حذف"].includes(confirm.trim().toUpperCase())}
          className="rounded-full bg-red-700 px-5 py-2.5 font-medium text-on-accent disabled:opacity-40"
        >
          {t.deleteButton}
        </button>
        {deleteFailed && (
          <p role="alert" className="text-sm font-medium text-red-800">
            {t.deleteError}
          </p>
        )}
      </form>
    </div>
  );
}
