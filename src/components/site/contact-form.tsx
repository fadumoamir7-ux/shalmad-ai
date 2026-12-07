"use client";

import { useState } from "react";
import { toast } from "sonner";

export function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error?.message || "Could not send message.");
        return;
      }
      toast.success("Message sent. We’ll get back to you soon.");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch {
      toast.error("Could not send message.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="mt-8 grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="text-[12.5px] text-muted">Name</span>
          <input
            required
            minLength={2}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="h-11 rounded-[12px] border border-[var(--line)] bg-[var(--s2)] px-3.5 text-[14px] text-ink outline-none focus:border-[var(--line-3)]"
            placeholder="Your name"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[12.5px] text-muted">Email</span>
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="h-11 rounded-[12px] border border-[var(--line)] bg-[var(--s2)] px-3.5 text-[14px] text-ink outline-none focus:border-[var(--line-3)]"
            placeholder="you@company.com"
          />
        </label>
      </div>
      <label className="grid gap-1.5">
        <span className="text-[12.5px] text-muted">Subject</span>
        <input
          required
          minLength={3}
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
          className="h-11 rounded-[12px] border border-[var(--line)] bg-[var(--s2)] px-3.5 text-[14px] text-ink outline-none focus:border-[var(--line-3)]"
          placeholder="How can we help?"
        />
      </label>
      <label className="grid gap-1.5">
        <span className="text-[12.5px] text-muted">Message</span>
        <textarea
          required
          minLength={10}
          rows={6}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className="resize-y rounded-[12px] border border-[var(--line)] bg-[var(--s2)] px-3.5 py-3 text-[14px] text-ink outline-none focus:border-[var(--line-3)]"
          placeholder="Share a short description. Don’t include passwords or API keys."
        />
      </label>
      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-11 w-fit items-center justify-center rounded-full bg-[var(--accent)] px-5 text-[14px] font-medium text-white transition hover:brightness-110 disabled:opacity-60"
      >
        {busy ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
