"use client";
import { useId, useRef, useState, type FormEvent } from "react";
export function Enquiry({
  label,
  summary,
  disabled = false,
  submitHint,
  formId,
  draft,
  onDraftChange,
  onPendingChange,
  done,
}: {
  label: string;
  summary: string;
  formId?: string;
  onPendingChange?: (pending: boolean) => void;
  draft?: { name: string; replyTo: string; message: string };
  onDraftChange?: (value: {
    name: string;
    replyTo: string;
    message: string;
  }) => void;
  disabled?: boolean;
  submitHint?: string;
  done: () => void;
}) {
  const [error, setError] = useState(""),
    [pending, setPending] = useState(false),
    busy = useRef(false);
  const hintId = useId();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current || disabled) return;
    busy.current = true;
    setPending(true);
    onPendingChange?.(true);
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
      onPendingChange?.(false);
    }
  }
  return (
    <form
      id={formId}
      className="collection-form"
      aria-label={label}
      onChange={(event) => {
        const field = event.target;
        if (
          draft &&
          (field instanceof HTMLInputElement ||
            field instanceof HTMLTextAreaElement) &&
          (field.name === "name" ||
            field.name === "replyTo" ||
            field.name === "message")
        )
          onDraftChange?.({ ...draft, [field.name]: field.value });
      }}
      onSubmit={submit}
    >
      <label>
        Your name
        <input
          name="name"
          defaultValue={draft?.name}
          required
          maxLength={100}
          autoComplete="name"
        />
      </label>
      <label>
        Email or WhatsApp number
        <input
          name="replyTo"
          defaultValue={draft?.replyTo}
          required
          maxLength={254}
          placeholder="So we can write back"
        />
      </label>
      <label>
        Anything we should know?
        <textarea
          name="message"
          defaultValue={draft?.message}
          maxLength={2000}
          placeholder="Flights, food, a birthday"
        />
      </label>
      <small>Preview only. Use test details.</small>
      {error && <p role="alert">{error}</p>}
      {submitHint && (
        <small className="enquiry-hint" id={hintId}>
          {submitHint}
        </small>
      )}
      {!formId && (
        <button
          className="solid-action"
          disabled={disabled || pending}
          aria-describedby={submitHint ? hintId : undefined}
        >
          {pending ? "Checking…" : label}
        </button>
      )}
    </form>
  );
}
