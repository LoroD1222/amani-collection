"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import type { Trip } from "./trip";

type Selection =
  Trip | { kind: "contact"; property: string; room: string; season: string };

export function useEnquiry(selection: Selection) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const sending = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    sending.current = true;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, ...selection }),
        signal: AbortSignal.timeout(10000),
      });
      const reply = await response.json();
      if (!form.isConnected) return;
      if (response.ok && reply.fixture === true) {
        router.push("/thank-you");
        return;
      }
      setError(
        typeof reply.message === "string" ? reply.message : "Please try again.",
      );
    } catch {
      if (!form.isConnected) return;
      setError(
        "The test couldn’t finish. Check your connection and try again.",
      );
    }
    sending.current = false;
    setPending(false);
  }
  return { submit, pending, error };
}
