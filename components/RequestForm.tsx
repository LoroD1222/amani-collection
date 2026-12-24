"use client";
import { useEnquiry } from "./useEnquiry";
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
  const { pending, error, submit } = useEnquiry(
    trip ?? {
      kind: "contact",
      property: stay ? "Eserian Ngorongoro" : "",
      room,
      season,
    },
  );
  return (
    <form
      method="post"
      action="/api/enquiry"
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
            {pending
              ? "Testing…"
              : error
                ? "Try again"
                : trip
                  ? "Send my route"
                  : "Send message"}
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
