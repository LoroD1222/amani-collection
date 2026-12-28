"use client";
import { createContext, useContext, useState } from "react";
import { Action } from "./Media";
const Selection = createContext({
  interest: "",
  choose: (_name: string) => {
    void _name;
  },
});
export const useSelection = () => useContext(Selection);
export function TripSelection({ children }: { children: React.ReactNode }) {
  const [interest, choose] = useState("");
  return (
    <Selection.Provider value={{ interest, choose }}>
      {children}
    </Selection.Provider>
  );
}
export function PlanLink({
  property,
  label = "Plan your trip",
  light = false,
}: {
  property?: string;
  label?: string;
  light?: boolean;
}) {
  const { choose } = useSelection();
  return (
    <Action
      href={
        property
          ? "/plan-your-trip?stay=" + encodeURIComponent(property)
          : "/plan-your-trip"
      }
      tone={light ? "light" : "clay"}
      onClick={() => {
        if (property) choose(property);
      }}
    >
      {label}
    </Action>
  );
}
