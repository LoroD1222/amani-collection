"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Action, Icon } from "./Media";
import { whatsApp } from "./content";
import type { Trip } from "./trip";
export function RequestForm({
  trip,
  room = "",
  season = "",
  stay = false,
}: {
  trip?: Trip;
  room?: string;
  season?: string;
  stay?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fields,
          ...(trip || {
            kind: "contact",
            property: stay ? "Eserian Ngorongoro" : "",
            room,
            season,
          }),
        }),
        signal: AbortSignal.timeout(10000),
      });
      const json = await res.json();
      if (!res.ok || json.fixture !== true) {
        setError(json.message || "Please try again.");
        setPending(false);
        return;
      }
      router.push("/thank-you");
    } catch {
      setError(
        "The test couldn’t finish. Check your connection and try again.",
      );
      setPending(false);
    }
  }
  return (
    <form
      className="request"
      onSubmit={submit}
      aria-label={trip ? "Send your route" : "Write to us"}
      aria-busy={pending}
    >
      {stay && (
        <p>
          Eserian Ngorongoro · {room} · {season} season
        </p>
      )}
      {(trip?.property || trip?.safari) && (
        <p>{trip.property || trip.safari}</p>
      )}
      <label>
        Your name
        <input
          name="name"
          required
          maxLength={100}
          pattern=".*\S.*"
          autoComplete="off"
        />
      </label>
      <label>
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="off"
          maxLength={254}
        />
      </label>
      <label>
        WhatsApp number, if you like
        <input
          name="phone"
          type="tel"
          placeholder="+"
          autoComplete="off"
          maxLength={30}
        />
      </label>
      <label>
        {trip ? "Anything we should know?" : "Your message"}
        <textarea
          name="message"
          required={!trip}
          maxLength={2000}
          placeholder={
            trip
              ? "Birthdays, allergies, children, a fear of small planes"
              : "Dates, people, places, questions"
          }
        />
      </label>
      <input
        hidden
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-label="Leave blank"
      />
      <div className="duo">
        <button disabled={pending} className="cta clay">
          <span>
            {pending ? "Testing…" : trip ? "Send my route" : "Send message"}
          </span>
          <i>
            <Icon name="arrow" size={22} />
          </i>
        </button>
        <Action tone="dark" chat href={whatsApp}>
          Chat instead
        </Action>
      </div>
      <small role="status">
        Preview only. Use test details. Nothing is sent or saved.
      </small>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
