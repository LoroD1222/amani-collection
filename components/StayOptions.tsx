"use client";
import {
  useSyncExternalStore,
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { Action, Photo } from "./Media";
export const roomOptions = [
  [
    "King suite",
    "kingSuite",
    "A wide king bed, woven rugs underfoot, and a lounge next door for slow mornings.",
  ],
  [
    "Twin with a view",
    "twinView",
    "Open the doors and the plains are right there, with two chairs already waiting.",
  ],
  [
    "King room",
    "kingRoom",
    "A big bed under a patterned wall hanging, with a lamp on each side.",
  ],
  [
    "Twin room",
    "twinRoom",
    "Two beds with a rug between them. Good for friends, or children sharing.",
  ],
] as const;
const rates = [
  ["Low", "March to May", ["288", "575", "863", "1,155"]],
  [
    "High",
    "January and February, June, and November to mid December",
    ["450", "600", "900", "1,200"],
  ],
  [
    "Peak",
    "July to October, and 20 December to 6 January",
    ["469", "625", "968", "1,250"],
  ],
] as const;
const Stay = createContext({
  room: 0,
  season: 0,
  setRoom: (_n: number) => {
    void _n;
  },
  setSeason: (_n: number) => {
    void _n;
  },
});
function onHistoryChange(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener("staychange", update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener("staychange", update);
  };
}

export function StayProvider({ children }: { children: ReactNode }) {
  const query = useSyncExternalStore(
    onHistoryChange,
    () => location.search,
    () => "",
  );
  const params = new URLSearchParams(query);
  const room = Math.max(
    0,
    roomOptions.findIndex(([name]) => name === params.get("room")),
  );
  const season = Math.max(
    0,
    rates.findIndex(([name]) => name === params.get("season")),
  );
  function select(key: string, value: string) {
    const url = new URL(location.href);
    url.searchParams.set(key, value);
    history.replaceState(null, "", url);
    window.dispatchEvent(new Event("staychange"));
  }
  const setRoom = (i: number) => select("room", roomOptions[i][0]);
  const setSeason = (i: number) => select("season", rates[i][0]);
  return (
    <Stay.Provider value={{ room, setRoom, season, setSeason }}>
      {children}
    </Stay.Provider>
  );
}
export function Dates() {
  const { room, season } = useContext(Stay);
  const prefs = new URLSearchParams({
    stay: "eserian",
    room: roomOptions[room][0],
    season: rates[season][0],
  });
  return <Action href={"/contact?" + prefs + "#write"}>Check dates</Action>;
}
export function Suites() {
  const { room, setRoom } = useContext(Stay);
  return (
    <div className="suites" data-state={roomOptions[room][0]}>
      <Photo
        name={roomOptions[room][1]}
        sizes="(max-width:52.5rem) 100vw,62vw"
        alt={roomOptions[room][0] + " at Eserian"}
      />
      <div>
        {roomOptions.map(([name, , copy], i) => (
          <div key={name}>
            <button
              data-room={name}
              aria-pressed={i === room}
              onClick={() => setRoom(i)}
            >
              {name}
            </button>
            {i === room && (
              <div aria-live="polite">
                <p>{copy}</p>
                <Dates />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
export function Rates() {
  const { season, setSeason } = useContext(Stay);
  return (
    <div className="tariff" data-state={rates[season][0]}>
      <div className="ink">
        <h2>What it costs</h2>
        <div>
          {rates.map(([name, dates], i) => (
            <button
              key={name}
              data-season={name}
              aria-pressed={i === season}
              onClick={() => setSeason(i)}
            >
              <span>{name} season</span>
              {dates}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p>A night, in US dollars, with everything included</p>
        <div aria-live="polite" className="nightly">
          {[
            "Single room",
            "Double room",
            "Triple room",
            "Family room or apartment",
          ].map((label, i) => (
            <div key={label}>
              <span data-audit-text>${rates[season][2][i]}</span>
              {label}
            </div>
          ))}
        </div>
        <Dates />
      </div>
    </div>
  );
}
