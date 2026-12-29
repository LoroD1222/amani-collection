"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Media";

type Field = { name: string; label: string; options: string[]; value: string };

const notes: Record<string, string> = {
  "3 to 5 days": "Three safaris",
  "7 to 10 days": "Four safaris",
  "12 to 15 days": "Two safaris",
  Comfortable: "Simpler lodges, same car and guide",
  Luxury: "The finest camps, same car and guide",
  "Not sure yet": "We’ll show you both",
};

function FinderField({ name, label, options, value }: Field) {
  const [selected, setSelected] = useState(value);
  const disclosure = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  function close() {
    if (disclosure.current) disclosure.current.open = false;
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <div className="safari-field">
      <details
        ref={disclosure}
        name="safari-choices"
        onBlur={(event) => {
          if (
            event.relatedTarget instanceof Node &&
            !event.currentTarget.contains(event.relatedTarget)
          )
            event.currentTarget.open = false;
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && disclosure.current?.open) {
            event.preventDefault();
            close();
          }
        }}
      >
        <summary ref={trigger}>
          <span>{label}</span>
          <strong>{selected}</strong>
          <i className="nav-chevron" aria-hidden="true" />
        </summary>
        <div
          className="safari-options"
          data-field={name}
          role="group"
          aria-label={label}
        >
          {options.map((option) => (
            <button
              type="button"
              key={option}
              aria-pressed={selected === option}
              onClick={() => {
                setSelected(option);
                close();
              }}
            >
              {option}
              {notes[option] && <small>{notes[option]}</small>}
            </button>
          ))}
        </div>
      </details>
      <label className="safari-native-field">
        {label}
        <select
          name={name}
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
        >
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function SafariFinder({ fields }: { fields: Field[] }) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      const opened =
        form.current?.querySelector<HTMLDetailsElement>("details[open]");
      if (
        opened &&
        event.target instanceof Node &&
        !opened.contains(event.target)
      )
        opened.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);
  return (
    <form
      ref={form}
      className="safari-finder"
      method="get"
      action="/safaris#itineraries"
      aria-label="Find a safari"
    >
      {fields.map((field) => (
        <FinderField key={field.name + field.value} {...field} />
      ))}
      <button type="submit" className="cta clay">
        <span>Show the safaris</span>
        <i>
          <Icon name="arrow" size={22} />
        </i>
      </button>
    </form>
  );
}
