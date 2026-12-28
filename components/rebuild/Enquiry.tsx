"use client";
import { useRef, useState, type FormEvent } from "react";
export function Enquiry({
  label,
  summary,
  disabled = false,
  formId,
  done,
}: {
  label: string;
  summary: string;
  formId?: string;
  disabled?: boolean;
  done: () => void;
}) {
  const [error, setError] = useState(""),
    [pending, setPending] = useState(false),
    busy = useRef(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current || disabled) return;
    busy.current = true;
    setPending(true);
    setError("");
    const fields = new FormData(e.currentTarget);
    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          kind: "collection",
          website: "",
          name: fields.get("name"),
          replyTo: fields.get("replyTo"),
          message: fields.get("message") || "",
          summary,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.fixture)
        throw Error(data.message || "Please try again.");
      done();
    } catch (e) {
      setError(
        e instanceof TypeError
          ? "Check your connection and try again."
          : e instanceof Error
            ? e.message
            : "Please try again.",
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <form
      id={formId}
      className="collection-form"
      aria-label={label}
      onSubmit={submit}
    >
      <label>
        Your name
        <input name="name" required maxLength={100} autoComplete="name" />
      </label>
      <label>
        Email or WhatsApp number
        <input
          name="replyTo"
          required
          maxLength={254}
          placeholder="So we can write back"
        />
      </label>
      <label>
        Anything we should know?
        <textarea
          name="message"
          maxLength={2000}
          placeholder="Flights, food, a birthday"
        />
      </label>
      <small>Preview only. Use test details.</small>
      {error && <p role="alert">{error}</p>}
      <button className="solid-action" disabled={disabled || pending}>
        {pending ? "Checking…" : label}
      </button>
    </form>
  );
}
