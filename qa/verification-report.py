"""Build the local Figma handoff from approved exports and recorded browser runs."""
import csv
import html
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import quote

ROOT = Path.cwd()
OUT = ROOT / "reports/rebuild/verification"
RUN = OUT / "drawer-final"
CACHE = ROOT / ".design/rebuild"
FIGMA = "https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id="
CONFIG = json.loads((ROOT / "qa/audit.rebuild.config.json").read_text())
FRAMES = json.loads((ROOT / "qa/rebuild-frames.json").read_text())["cases"]
CASE = {c["id"]: c for c in CONFIG["cases"]}
FRAME = {c["id"]: c for c in FRAMES}
VARIANTS = json.loads((ROOT / "qa/rebuild-variants.json").read_text())
GEOMETRY = json.loads((CACHE / "final-geometry.json").read_text())
ENGINES = ("chromium", "webkit")
ESC = html.escape


def read(path, fallback=None):
    return json.loads(path.read_text()) if path.is_file() else fallback


def write(name, obj):
    (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")))


def href(path):
    p = Path(path)
    if not p.is_absolute():
        p = OUT / p
    return "/" + quote(str(p.relative_to(ROOT)), safe="/")


def link(url, label):
    return '<a href="' + ESC(str(url), quote=True) + '">' + ESC(str(label)) + "</a>"


def local(path, label):
    return link(href(path), label)


def fig(node):
    if not node:
        return "No native export"
    return link(FIGMA + quote(node.replace(":", "-"), safe="-"), node)


def doc(title, body):
    return '<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+ESC(title)+'''</title><style>
    *{box-sizing:border-box}body{margin:0;background:#faf8f4;color:#272421;font:16px/1.5 system-ui,sans-serif}main{max-width:1480px;margin:0 auto;padding:30px clamp(16px,4vw,70px)}
    h1,h2,h3{font-family:Georgia,serif;line-height:1.12;font-weight:500}h1{font-size:clamp(36px,5vw,72px);margin:.35em 0}h2{margin:1.8em 0 .5em}p{max-width:85ch}a{color:#743c19;text-underline-offset:3px}nav{display:flex;flex-wrap:wrap;gap:8px 22px}
    .scroll{overflow:auto;margin-bottom:14px}table{width:100%;border-collapse:collapse;font-size:14px}th,td{padding:9px 11px;border-bottom:1px solid #d8cfc3;text-align:left;vertical-align:top}th{background:#ede8df;white-space:nowrap}tr:nth-child(even){background:#f3eee7}small{display:block;color:#625b55}
    details{margin:8px 0}summary{cursor:pointer;font-weight:600;padding:8px 0}code{overflow-wrap:anywhere}img{display:block;width:100%;height:auto;border:1px solid #c8bfb5}input{margin:10px 0;padding:10px;min-width:260px}video{width:min(720px,100%)}:focus-visible{outline:3px solid #05669b;outline-offset:3px}.numbers{font:600 1.12rem system-ui}
    </style><main><nav>'''+local("index.html","Verification")+local("motion.html","Motion")+local("layers.html","Element comparisons")+local("variant-states.html","Component states")+local("passes.html","15 review passes")+link("http://127.0.0.1:3124/restaurants","Local preview")+"</nav><h1>"+ESC(title)+"</h1>"+body+"</main></html>"


def table(head, rows):
    header = "".join("<th>"+ESC(h)+"</th>" for h in head)
    body = "".join("<tr>"+"".join("<td>"+str(x)+"</td>" for x in row)+"</tr>" for row in rows)
    return '<div class="scroll"><table><thead><tr>'+header+"</tr></thead><tbody>"+body+"</tbody></table></div>"


def route_states():
    inventory = []
    for c in CONFIG["cases"]:
        f = FRAME.get(c["id"], {})
        inventory.append(dict(case=c["id"],route=c["route"],state=c.get("steps", []),expectedHTTP=c.get("expectedStatus", 200),
            nativeFrames=f.get("frames", []), figmaComponent=c.get("figmaNode"), pageSources=c.get("references", {}), referenceType=c.get("referenceLineage","Current native frame"), widths=c.get("widths",[v["width"] for v in CONFIG["viewports"]]),
            sections=[dict(id=s["id"],selector=s["selector"],references=s.get("references",{}),
            unverifiedMobile=s.get("unverifiedMobileSection")) for s in c["sections"]]))
    write("routes.json", inventory)
    return inventory


def selector(path, control, source):
    if control: return control
    t=" / ".join(path).lower()
    rules=[("what’s on the table",".dish-show"),("turning table",".dish-show"),("mobile dishes",".dish-show"),("gallery",".gallery-stage"),("on this page",".section-tabs"),("bottom bar",".bottom-bar"),("rooms",".rooms-feature"),("tents",".rooms-feature"),("villa",".rooms-feature"),("prices",".price-card"),("opening times",".restaurant-hours"),("activity details",'[data-audit-overlay="activity-details"]'),("restaurant details",'[data-audit-overlay="restaurant-details"]'),("book a stay",'[data-audit-overlay="booking-panel"]'),("request sent",".confirm-picture"),("back and next",".builder-actions"),("plan your trip, step",".trip-builder"),("footer","footer"),("question","details, .faq"),("hero",".hero, .stay-hero"),("itinerar",".route-preview"),("navigation","header"),("menu","header"),("ready-made safaris","#ready-made-safaris"),("map",".arrival-map, .trip-map, #locations"),("our restaurants",".restaurant-grid"),("our story",".page-our-story"),("choose a room",".room-tabs")]
    return next((v for k,v in rules if k in t),None)


def action_list(actions):
    for a in actions:
        yield a
        if a.get("type")=="CONDITIONAL":
            for condition in a.get("conditionalBlocks",[]):
                yield from action_list(condition.get("actions",[]))


def motion_table():
    rows=[];summaries=[];contexts=[]
    for case in FRAMES:
        for frame in case["frames"]:
            key=frame["node"]; f=read(CACHE/(key.replace(":","-")+".json"))
            if not f:continue
            contexts.append((key,case["route"],str(frame["width"]),None,f,case["id"]))
    shared = [
        ("29:394", "Desktop hero autoplay variants", "/", ".hero"),
        ("120:1296", "Mobile hero autoplay variants", "/", ".hero"),
        ("7:51", "Clay button hover variants", "Shared buttons", ".cta"),
        ("280:4497", "Eserian FAQ topics", "/properties/eserian-ngorongoro", ".faq-split"),
        ("574:8675", "Stays menu links", "Shared navigation", "header"),
    ]
    masters=VARIANTS+[dict(component=node, name=name, route=route, control=scope) for node,name,route,scope in shared]+[{"component":"429:5055","name":"Dishes, turning table","route":"/restaurants","control":".dish-show"},{"component":"640:10000","name":"Mobile dishes","route":"/restaurants","control":".dish-show"},{"component":"29:751","name":"Home hero","route":"/","control":".hero"}]
    named={v["node"]:v["name"] for g in VARIANTS for v in g["variants"]}
    positions=read(ROOT/"components/rebuild/dish-positions.json")
    dishes=read(ROOT/"components/rebuild/dining.json")["dishes"]
    for i,p in enumerate(positions):
        for k in ("mobile","desktop"):named[p[k]]=dishes[i]["name"]
    for group in masters:
        node=group["component"];k=node.replace(":","-")
        def get(t):
            direct=read(CACHE/("master-"+t+"-"+k+".json"))
            confirmed=read(CACHE/("confirmed-"+t+"-"+k+".json"),[])
            return direct if direct is not None else (json.loads(confirmed[0]) if confirmed else {})
        interactions,motion=get("interaction"),get("motion")
        if not interactions:continue
        width="390" if node in ("640:10000","120:1296") else "1440" if node in ("429:5055","29:751","29:394","574:8675") else "component master"
        contexts.append((node,group["route"],width,group["control"],{"interactions":[json.dumps(interactions)],"motion":[json.dumps(motion)]},group["name"]))
    for node,route,bp,control,context,name in contexts:
        a=json.loads(context["interactions"][0])
        named.update({src["id"]:src["name"] for src in a.get("sources",[]) if "=" in src["name"]})
        tracks=json.loads(context["motion"][0]) if context.get("motion") else {}
        summaries.append({"node":node,"route":route,"breakpoint":bp,"name":name,"sourceCount":a.get("total"),"emitted":a.get("emitted"),"truncated":a.get("truncated"),"authoredTracks":len(tracks.get("nodes",[])),"timelineCohorts":tracks.get("timelineCohorts",[])})
        for src in a.get("sources",[]):
            path=src.get("path",[]);layer=src["name"];sel=selector(path,control,layer)
            for ev in src["interactions"]:
                for action in action_list(ev["actions"]):
                    trans=action.get("transition") or {}; dest=action.get("destinationId") or action.get("url") or ""
                    target=action["type"];trigger=ev["trigger"]; duration=round(trans.get("duration",0)*1000);delay=round(trigger.get("delay",0)*1000)
                    typ=trans.get("type","No transition specified");ease=trans.get("easing",{}).get("type","");dirn=trans.get("direction","")
                    hero_timer=trigger["type"]=="AFTER_DELAY" and route=="/" and any("hero" in segment.lower() for segment in path)
                    initial=" / ".join(path);end=named.get(dest,dest) or action.get("variableId") or target
                    if action.get("variableValue"):
                        end += " → " + json.dumps(action["variableValue"].get("value"),ensure_ascii=False,separators=(",",":"))
                    state="Exact Figma values" if trans else "No authored transition"
                    verification="Browser interpolation unmeasured"
                    moving="Container or variant subtree; matched-layer interpolation unmeasured" if trans else "No animated layers specified"
                    if route=="/restaurants" and (node in ["429:5055","640:10000"] or "What’s on the table" in path) and dest in named and target=="CHANGE_TO":
                        moving="Five named plate layers, heading, shadow, caption, selected pick" if bp=="1440" else "Selected plate and heading, caption, selected pick";verification="Browser transform/opacity snapshots and real-time playback"; sel=".dish-plate, .dish-title, .dish-description, .dish-picks"
                    elif hero_timer:
                        moving="Hero scene, title and foreground";verification="Browser autoplay loop and computed dissolve timing"
                    elif typ=="PUSH" and route=="/plan-your-trip":
                        moving="Outgoing and incoming planner viewport";verification="Mobile Next and Back playback";sel=".builder-actions"
                    elif sel==".route-preview" and typ=="SMART_ANIMATE":
                        moving="Selected route paths and stop labels, day card image and copy";verification="Measured route-path opacity timing and interactive stop/day reversal; card layer interpolation unverified"
                    elif sel==".gallery-stage" and trans:
                        moving="Photo, caption and selected thumbnail";verification="Gallery photo sampled; caption and thumbnail timing unverified"
                    rows.append([route,bp,node,src["id"],dest,layer,trigger["type"],target,typ,moving,initial,str(end),delay,duration,ease,dirn,
                       "Autoplay while visible; pauses on interaction" if hero_timer else ("Once after delay" if trigger["type"]=="AFTER_DELAY" else "Once per trigger"),sel or "Selector unverified",state,verification])
    headers=["Route","Breakpoint","Source frame or master","Source node","Destination","Trigger layer","Trigger","Action","Transition","Animated layers","Initial state","Final state","Delay ms","Duration ms","Easing","Direction","Loop","Browser selector or scope","Design evidence","Browser verification"]
    rows.append(["Shared main navigation", "Above 960 px", "", "", "", "Stays, Activities, Dining, Our story", "Pointer, keyboard or route change", "Select navigation item", "Glass highlight", "Pill position, width, opacity", "Previously indicated link", "Hovered, focused or current link", 0, 580, "Pill cubic-bezier(.42,0,.22,1); width 480 ms; opacity 200 ms; route crossfade 300 ms", "Across the navigation", "Once per selection", ".glass-indicator", "User-requested adaptation, December 28", "Interpolation sampled in Chromium and WebKit at 1038 px. Reduced motion switches immediately."])
    with (OUT/"motion-table.csv").open("w",newline="") as f:
        writer=csv.writer(f);writer.writerow(headers);writer.writerows(rows)
    write("motion-contexts.json",summaries)
    browser=read(RUN/"motion/sequences.json",{"results":[]})
    demo=[]
    for r in browser["results"]:
        folder="drawer-final/motion/"+r["engine"]+"-"+str(r["width"])+"/"
        for c in r["checks"]:
            files=[local(folder+key,key.replace(".webm"," playback")) for key in [c["name"]+".webm"] if (OUT/folder/key).is_file()]
            if c["name"]=="turning-table":
                files+=[local(folder+"dish-"+key+".png",key) for key in ("trigger","quarter","half","finish")]
            demo.append([r["engine"],r["width"],c["name"],"Passed" if c["passed"] else ESC(c.get("error",""))," · ".join(files)])
    compact=[];seen=set()
    for r in rows:
        if r[8]=="No transition specified":continue
        k=(r[0],r[1],r[8],r[13],r[7],r[15],r[17])
        if k in seen:continue
        seen.add(k)
        compact.append([ESC(r[0]),ESC(r[1]),fig(r[3]),fig(r[4]) if re.match(r'^\d+:\d+',r[4]) else ESC(r[4]),ESC(r[5]),ESC(r[8]),str(r[12])+" / "+str(r[13]),ESC(r[14]+" "+r[15]),ESC(r[17])])
    body="<p>"+local("motion-table.csv","Complete transition table with every extracted action")+" · "+local("motion-contexts.json","Figma source coverage and authored track counts")+" · "+local("drawer-final/motion/sequences.json","Browser measurements")+"</p>"
    body+="<p>The design columns record prototype values. The browser verification column identifies the measurements available for each family. The grouped table below shows one source for each browser scope, trigger action and timing. The CSV retains individual source layers and destinations.</p>"
    body+="<h2>Playback and intermediate frames</h2>"+table(["Browser","Viewport","Sequence","Result","Evidence"],demo)
    retest_path = RUN / "motion-repeat/sequences.json"
    if retest_path.is_file():
        repeats = [check for profile in read(retest_path)["results"] for check in profile["checks"]]
        body+=f"<p>Repeat run after an initial WebKit phone itinerary selection failure. {sum(check['passed'] for check in repeats)} of {len(repeats)} sequence checks passed on repeat. "+local(retest_path,"Repeat measurements")+" · "+local(RUN/"motion-repeat/webkit-390/itinerary-map.webm","Repeated phone itinerary playback")+".</p>"
    body+="<p>The glass navigation is a user-requested addition. Its 1038 px recordings show the moving pill, keyboard traversal, route changes and reduced motion. "+" · ".join(local(RUN/"glass-navigation"/engine/"switching.webm",engine+" navigation") for engine in ENGINES)+".</p>"
    body+="<p>Phone recordings use a browser viewport. The Chromium gallery recording at 390 px also used 4× CPU throttling. Hardware playback and WebKit system zoom have no evidence.</p>"
    for w in (390,1440):body+=local(f"drawer-final/motion/{w}/gallery.webm",f"Gallery playback, {w} px")+" · "
    body+="<h2>Motion sign-off still needed</h2>"
    body+=table(["Family","Verified","Open decision or comparison"],[
        ["Turning table", "Desktop and phone animation samples, 10 native variants, reversal, resize, focus and reduced motion", "Phone keeps the current dish visible in the scrollable strip and uses a darker selected button. Compare the five phone pairs before design sign-off."],
        ["Hero", "Four-state timer loop, separate manual and autoplay timings in both browsers, pause offscreen and while hidden", "The location captions update on selection. Separate caption-layer interpolation and the hero image crops remain open."],
        ["Route links and dialogs", "Destination, reopening, Escape, focus restoration and several gallery samples", "Figma uses node-specific 250 and 300 ms dissolves. Full cross-page transition and overlay exit parity has no frame-by-frame comparison."],
        ["Itinerary maps", "Nine composed desktop parent references. Real map markers switch the selected day, day photo, card and highlighted legs. Playback measures the 450 ms ease-in-out transition and reversal.", "Phone uses a scrollable map with separate day controls. Every day has an interaction screenshot. The dedicated component pairs cover the first day of each route."],
        ["Room and rate variants", "Mapped controls, synchronized visible copy, room image identity and displayed rate after rapid selection", "Individual shared-layer trajectories for seasonal imagery still need comparison."],
        ["FAQ and clay button variants", "The component master uses node-specific transitions. Phone FAQ disclosure and reduced motion have computed timing readings.", "State selectors and final images are available. A matching numeric duration alone does not verify all Smart Animate layers."],
        ["Planner and confirmation", "Motion recordings of Next/Back, submitted fixtures, retry, preserved answers and selected route", "The enquiry service uses fixtures. Several final layout and confirmation typography differences are visible in the native pairs."],
        ["Farmhouse table studies", "Three named component variants in the inventory", "No confirmed opening control on the supplied pages. They are excluded from interaction-match counts."],
    ])
    body+="<h2>Prototype transitions by browser scope</h2>"+table(["Route","Width","Trigger node","Destination","Layer","Transition","Delay / duration ms","Easing and direction","Scope"],compact)
    (OUT/"motion.html").write_text(doc("Motion verification",body))


def norm(s):
    return re.sub(r"[^\w$]+"," ",str(s).casefold(),flags=re.UNICODE).strip()


def element_report():
    counts=Counter();records=[]
    assets={**read(ROOT/"qa/assets.json"),**read(ROOT/"qa/page-assets.json")["sources"]}
    by_hash=defaultdict(set)
    for name,asset in assets.items():
        prefix=(asset.get("hash","") if isinstance(asset,dict) else str(asset)).split(".")[0]
        if re.fullmatch(r"[0-9a-f]{8,40}",prefix):by_hash[prefix[:8]].add(name)
    for c in FRAMES:
        spec=CASE[c["id"]]
        for frame in c["frames"]:
            node=frame["node"];width=frame["width"]; source=read(CACHE/("check-layers-"+node.replace(":","-")+".json"),[])
            by_id={s.get("references",{}).get(str(width),{}).get("node"):s["id"] for s in spec["sections"]}
            for s in spec["sections"]:
                if s.get("unverifiedMobileSection") and width==390:by_id[s["unverifiedMobileSection"]]=s["id"]
            geo={k:(x,y) for k,n,x,y,w,h in GEOMETRY[node]["children"]}
            for engine in ENGINES:
                path=RUN/"matrix"/engine/"round-1"/c["id"]/str(width)/"elements.json";el=read(path)
                if el is None:continue
                for sect,layer,kind,label,x,y,w,h,font,asset in source:
                    key=by_id.get(sect)
                    if c["kind"]=="overlay":key=spec["sections"][0]["id"]
                    if c["kind"]=="step":key="step-content"
                    items=next((v for k,v in el.items() if k.endswith("/"+str(key))),[])
                    if c["kind"]=="overlay" and not items:items=next(iter(el.values()),[])
                    site=None;status="No section mapping"
                    if items:
                        relevant={"image":{"img"},"control":{"a","button","summary","input","select"},"text":{"h1","h2","h3","h4","p","span","strong","small","a","button","summary","b","label","output","dt","dd"}}[kind]
                        candidates=[r for r in items if r["tag"] in relevant]
                        if kind=="image":
                            matches=[]
                            for candidate in candidates:
                                file=Path(candidate["attributes"].get("src") or "").name
                                stem=re.sub(r"-[0-9]+$","",Path(file).stem)
                                if asset and (asset in file or stem in by_hash.get(asset[:8],())):matches.append(candidate)
                        else:
                            value=norm(re.sub(r'^(button|pick|go to|photo|show|tile):\s*','',label,flags=re.I))
                            matches=[r for r in candidates if value and any(norm(v)==value for v in (r["text"],r["attributes"].get("aria-label","")))]
                        # Nested controls often repeat their span's label. Prefer a semantic leaf for text comparison.
                        if kind=="text" and len(matches)>1:
                            headings=[r for r in matches if r["tag"] in ("h1","h2","h3","h4","p")]
                            if len(headings)==1:matches=headings
                        status="Unique content or asset correspondence" if len(matches)==1 else "Multiple candidates" if matches else "No exact label or asset correspondence"
                        if len(matches)==1:site=matches[0]
                    rec={"case":c["id"],"route":c["route"],"width":width,"engine":engine,"frame":node,"section":sect,"browserSection":key,"layer":layer,"type":kind,"figmaText":label,"figmaImage":asset,"figmaBox":[x,y,w,h],"figmaFontSize":font,"status":status}
                    if site:
                        rec["browser"]={"selector":site["selector"],"tag":site["tag"],"text":site["text"],"attributes":site["attributes"],"boxRelativeToSection":site["box"],"styles":{k:v for k,v in site["styles"].items() if k in ["font-size","line-height","letter-spacing","padding","object-fit","object-position","border-radius","color","background-color"]}}
                        rec["sizeDeltaPx"]=[round(site["box"][2]-w,1),round(site["box"][3]-h,1)]
                        if font:rec["fontDeltaPx"]=round(float(site["styles"].get("font-size","0px").removesuffix("px"))-font,2)
                        if sect in geo and key and c["kind"]=="page":rec["positionDeltaFromLiveSectionPx"]=[round(site["box"][0]-(x-geo[sect][0]),1),round(site["box"][1]-(y-geo[sect][1]),1)]
                    records.append(rec);counts[(c["id"],engine,width,status)]+=1
    write("elements.json",records)
    rows=[]
    for id_,engine,width in sorted(set(k[:3] for k in counts)):
        rows.append([ESC(id_),engine,width]+[counts[(id_,engine,width,state)] for state in ["Unique content or asset correspondence","Multiple candidates","No exact label or asset correspondence","No section mapping"]])
    body="<p>"+local("elements.json","Layer-by-layer data, selectors, dimensions, crops and measured typography")+"</p><p>Text and asset identity establish correspondence. Geometry and font deltas are retained for inspection. A unique text match alone does not establish visual parity. Live Figma section coordinates can differ from the frozen full-page export. Frozen page and section PNG comparisons determine the visual result.</p>"+table(["State","Browser","Width","Unique correspondence","Ambiguous","Unpaired","Unmapped section"],rows)
    body+='''<h2>Find a layer</h2>
    <label>Page or state <select id="case"></select></label>
    <label>Browser <select id="engine"></select></label>
    <label>Width <select id="width"></select></label>
    <label>Layer type <select id="type"></select></label>
    <label>Correspondence <select id="status"></select></label>
    <br><label>Text, asset hash, section or node <input id="query" type="search"></label>
    <p aria-live="polite" id="range"></p>
    <button type="button" id="previous">Previous 50</button> <button type="button" id="next">Next 50</button>
    <div class="scroll"><table><thead><tr><th>Page / section</th><th>Figma layer</th><th>Kind and result</th><th>Browser selector</th><th>Size Δ (w, h)</th><th>Position Δ (x, y)</th><th>Font size Δ</th><th>Image fit and position</th></tr></thead><tbody id="rows"></tbody></table></div>
    <script>
    (async () => {
      const data = await (await fetch("elements.json")).json();
      const field = id => document.getElementById(id);
      const keys = ["case","engine","width","type","status"];
      const initial = new URLSearchParams(location.search);
      let offset = 0;
      for (const key of keys) {
        const menu = field(key);
        menu.append(new Option("All", ""));
        for (const value of [...new Set(data.map(row => String(row[key])))].sort()) menu.append(new Option(value,value));
        if ([...menu.options].some(option=>option.value===initial.get(key))) menu.value=initial.get(key);
        menu.addEventListener("change", () => {offset=0;render()});
      }
      function render(){
        const query=field("query").value.toLowerCase();
        const filtered=data.filter(row=>keys.every(key=>!field(key).value || String(row[key])===field(key).value) &&
          [row.figmaText,row.figmaImage,row.layer,row.browserSection,row.browser?.selector].some(x=>String(x??"").toLowerCase().includes(query)));
        const body=field("rows");
        body.replaceChildren();
        for(const row of filtered.slice(offset,offset+50)){
          const tr=body.insertRow();
          const style=row.browser?.styles||{};
          const values=[row.case+" / "+(row.browserSection||row.section),row.layer+" · "+row.figmaText,row.type+" · "+row.status,row.browser?.selector,row.sizeDeltaPx?.join(", "),row.positionDeltaFromLiveSectionPx?.join(", "),row.fontDeltaPx, [style["object-fit"],style["object-position"]].filter(Boolean).join(" · ")];
          for(const value of values) tr.insertCell().textContent=value??"—";
        }
        field("range").textContent=filtered.length ? (offset+1)+"–"+Math.min(offset+50,filtered.length)+" of "+filtered.length+" layers" : "No matching layers";
        field("previous").disabled=offset===0;
        field("next").disabled=offset+50>=filtered.length;
      }
      field("query").oninput=()=>{offset=0;render()};
      field("previous").onclick=()=>{offset=Math.max(0,offset-50);render()};
      field("next").onclick=()=>{offset+=50;render()};
      render();
    })().catch(()=>document.getElementById("range").textContent="Open the local evidence server to load the element data.");
    </script>'''
    (OUT/"layers.html").write_text(doc("Headings, controls and image layers",body))

PASS_NAMES = [
    "Frame coverage and route identity", "Hero composition and first paint",
    "Headings, body type and wrapping", "Images, cutouts and crop",
    "Buttons, selected states and links", "Vertical rhythm and section boundaries",
    "Phone navigation and focus", "Tablet reflow and landscape",
    "Stay rooms, seasons and prices", "Galleries, overlays and confirmations",
    "Nine itineraries and map controls", "Five planner steps and fixture states",
    "Dining variants and the turning table", "Accessibility and production metadata",
    "Final native comparisons and unresolved references",
]


def native_unit(c, width):
    frame = next((f for f in FRAME.get(c["id"],{}).get("frames",[]) if f["width"]==width),None)
    if c.get("capturePage", True):
        return frame, "page"
    unit = next((section["id"] for section in c["sections"] if frame and
                 section.get("references", {}).get(str(width), {}).get("node") == frame["node"]), None)
    return frame, unit


def receipt_stats(receipts):
    stats=Counter()
    for r in receipts:
        stats["cases"]+=1
        spec=CASE[r["id"]]
        f,unit = native_unit(spec,r["width"])
        lineage=spec.get("referenceLineage","")
        seen=False
        for shot in r.get("captures",[]):
            state=shot["status"]
            stats[state]+=1
            if f and shot["name"]==unit and shot.get("figmaNode")==f["node"]:
                stats["native "+state]+=1;seen=True
            elif state in ("match","diff"):
                if lineage.startswith("archived"):stats[("archive page " if shot["name"]=="page" else "archive section ")+state]+=1
                elif lineage.startswith("current composed"):stats["itinerary component "+state]+=1
                else:stats["section "+state]+=1
        if f and not seen: stats["missing native capture"]+=1
        stats["errors"]+=sum(1 for issue in r.get("failures",[]) if not issue.endswith(" · diff"))
    return stats


def image_links(shot):
    path=Path(shot["candidate"])
    links=[local(path,"Browser")]
    if shot.get("reference"):
        links.extend([local(shot["reference"],"Figma source"),local(path.with_suffix(".pair.png"),"Pair"), local(path.with_suffix(".diff.png"),"Diff")])
    return " · ".join(links)



# Observations from inspection of the approved export and browser images.
CASE_NOTES = {
    "home": "The main headline wraps as in the source at desktop. The tent image crop and sky color differ. The restaurant teaser is much darker at the bottom, and Find your room still has a large image discrepancy.",
    "activities": "Nine itinerary maps use the source master’s route lines, clickable stops, selected-day highlights and photos. The native route examples include Figma’s complete terrain composition. Phone uses a horizontally scrollable map and stacked day card.",
    "dining": "The five-plate turning table has individual native comparisons. The reservations scene uses the actual Figma field and waiter layers, with separate desktop contact and phone layouts. The entire restaurants page is scored independently of the dish widget.",
    "our-story": "The year sits between the background image and its foreground mask in all five timeline states. The phone separates the year picture, selector and description. Review the founders section and timeline pair for the remaining composition differences.",
    "plan-your-trip": "The map and nights controls work. At desktop the browser's trip-builder bounds include the contact area below the actions. The source crop ends earlier and the nights summary differs.",
    "eserian-ngorongoro": "The Olduvai food card now uses the master’s overlapping 1360 × 640 desktop layout. The separate mobile framing and closing scene still need design sign-off.",
    "amani-safari-lodge": "The room title, garden dining view and closing logo treatment have been revised. Compare the remaining room crops, food copy and image positions in the native pairs.",
    "amani-lamai-luxury-camp": "The lunch scene now uses a light dish card over the view. Its portrait source is cropped differently across breakpoints. Check the By the fire closing scene as well as lunch.",
    "amani-farmhouse": "The closing pool photograph now includes the light logo area above it. The included amenities still frame the pool and loungers differently.",
    "lobo-luxury-lodge": "The view is ready uses the same building opening, with a smaller heading at the bottom of the browser image. The source puts the large heading at the top. The dinner section now has the source’s light card treatment.",
    "lobo-luxury-camp": "Dinner in the bush uses the lighter card, overlapping panel proportions and supplied dish image. The closing scene still differs in its framing.",
    "activity-details": "The right-hand desktop drawer, elephant and heading align closely. The copy and lower actions account for remaining differences.",
    "restaurant-details": "The desktop drawer uses the correct dish photograph and restaurant. The browser wraps the restaurant name onto two lines and lays out the opening and contact details differently.",
    "trip-sent": "Both versions have the same guide photograph and confirmation heading. The browser lists the fixture's selections, which changes the summary copy and its layout.",
    "planner-step-2": "The mobile month picker and scene are present. The selected month color, wildlife image crop and footer controls differ.",
    "planner-step-5": "The final map and traveller form are present. The form and closing action have different vertical spacing from the native phone frame.",
}

def case_report(c, receipts):
    name=c["id"];current=[r for r in receipts if r["id"]==name]
    frame_info=FRAME.get(name,{}).get("frames",[])
    node_ids=[f["node"] for f in frame_info] or ([c["figmaNode"]] if c.get("figmaNode") else [])
    route_url="http://127.0.0.1:3124"+c["route"]
    header="<p>"+link(route_url,c["route"])+" · "+(" · ".join(fig(n) for n in node_ids) or "No supplied Figma frame")+"</p>"
    if c.get("steps"):
        desc=[s["action"]+" "+s["selector"]+(" → "+s["waitFor"] if s.get("waitFor") else "") for s in c["steps"]]
        header+="<p>Browser state</p><ol>"+"".join("<li><code>"+ESC(x)+"</code></li>" for x in desc)+"</ol>"
    else:header+="<p>Initial route state.</p>"
    lineage=c.get("referenceLineage","")
    if lineage.startswith("archived"):
        header+="<p>Desktop comparisons use the retained December 23–24 Figma exports. The source node was unavailable on the December 28 canvas. Phone has responsive and interaction evidence only.</p>"
    elif lineage.startswith("current composed"):
        header+="<p>The desktop component comparison uses the first day from the current Figma master. The crop includes the underlying map from the composed 1440 px parent. Phone has interaction coverage. The day-state test visits every day of this route.</p>"
    elif not frame_info:header+="<p>No paired native export was supplied for this state.</p>"
    last={}
    for r in current:last[(r["engine"],r["width"])]=r
    rows=[];single=[]
    for (engine,w),r in sorted(last.items()):
        f,unit=native_unit(c,w)
        for shot in r["captures"]:
            if (f and shot["name"]==unit) or (lineage and shot.get("reference") and shot["name"] in ["page","route"]):single.append((engine,w,shot))
            diff=shot.get("ratio");state=shot["status"];dimension=shot.get("actualSize","")+" / "+shot.get("expectedSize","") if "actualSize" in shot else "—"
            rows.append([engine,w,ESC(shot["name"]),fig(shot["figmaNode"]) if shot.get("reference") else "No paired export",ESC(state),
                f"{diff:.2%}" if diff is not None else "—",ESC(dimension),image_links(shot)])
    s=receipt_stats(current)
    body=header+f'<p>{s["cases"]} browser observations. {s["native match"]} native state matches, {s["native diff"]} native state differences. {s["section match"]} section matches and {s["section diff"]} section differences.</p>'
    if lineage.startswith("archived"):body+=f'<p>Archived pages matched {s["archive page match"]} times and differed {s["archive page diff"]} times. Archived section comparisons matched {s["archive section match"]} times and differed {s["archive section diff"]} times.</p>'
    if lineage.startswith("current composed"):body+=f'<p>The current first-day component matched {s["itinerary component match"]} times and differed {s["itinerary component diff"]} times at 1440 px.</p>'
    if name in CASE_NOTES:
        body+="<p>"+ESC(CASE_NOTES[name])+"</p>"
    if frame_info:
        body+="<p>"+link(href("layers.html")+"?case="+quote(name),"Inspect this page’s headings, controls and image layers")+"</p>"
    largest=[]
    for (engine,w),r in sorted(last.items()):
        frame,unit=native_unit(c,w)
        if engine!="chromium" or frame is None:continue
        diffs=sorted((shot for shot in r["captures"] if shot["status"]=="diff" and shot["name"]!=unit),key=lambda shot:-shot["ratio"])[:3]
        largest.extend([[w,ESC(shot["name"]),f"{shot['ratio']:.2%}",str(shot["actualSize"]),str(shot["expectedSize"]),image_links(shot)] for shot in diffs])
    if largest:
        body+="<h2>Largest native section differences</h2>"+table(["Width","Section","Changed pixels","Browser","Figma","Evidence"],largest)
    body+="<h2>Latest screenshot for each width and engine</h2>"+table(["Browser","Width","Scope","Source","Result","Changed pixels","Browser / Figma","Evidence"],rows)
    issues=[(r["round"],r["engine"],r["width"],x) for r in current for x in r.get("failures",[]) if not x.endswith(" · diff")]
    if issues:body+="<h2>Capture or browser findings</h2>"+table(["Round","Engine","Width","Finding"],[[a,b,d,ESC(e)] for a,b,d,e in issues])
    repeats=[]
    for path in sorted((RUN/"rechecks").glob("*/round-*/"+name+"/*/result.json")):
        retest = read(path)
        count = sum(not issue.endswith(" · diff") for issue in retest["failures"])
        repeats.append([retest["engine"],retest["width"],len(retest["captures"]),count,local(path,"Repeat receipt")])
    if repeats:
        body+="<h2>Targeted recaptures</h2>"+table(["Browser","Width","Captured scopes","Other findings","Evidence"],repeats)
    (OUT/"cases").mkdir(exist_ok=True);(OUT/"cases"/(name+".html")).write_text(doc(name.replace("-"," ").capitalize(),body))
    return [local("cases/"+name+".html",name),link(route_url,c["route"])," · ".join(fig(n) for n in node_ids) or "No native export",
            "<br>".join(ESC(f"{engine} {w}px · {shot['ratio']:.2%} · {shot['status']}") for engine,w,shot in single if 'ratio' in shot) or "Responsive / interaction evidence",
            str(s["section match"])+" / "+str(s["section diff"])]



def variant_report():
    observed = defaultdict(list)
    for path in sorted((RUN/"variants").glob("*/*/report.json")):
        profile = read(path)
        for row in profile["results"]:
            observed[(row["component"],row.get("node"))].append((path.parent,profile, row))
    groups = []
    for group in VARIANTS:
        rows=[]
        for variant in group["variants"]:
            shots=[]
            for folder,profile,result in observed[(group["component"],variant["node"])]:
                description=f"{profile['engine']} · {profile['width']} px"
                shots.append(local(folder/result["file"],description) if result.get("file") else ESC(result.get("error","Capture unavailable")))
            evidence = " · ".join(shots)
            if not evidence:
                evidence = "Awaiting browser evidence" if group.get("control") else "No opening control verified"
            rows.append([ESC(variant["name"]), fig(variant["node"]), evidence])
        groups.append("<details><summary>"+ESC(group["name"])+"</summary><p>"+link("http://127.0.0.1:3124"+group["route"],group["route"])+" · "+fig(group["component"])+" · <code>"+ESC(group.get("control") or "Unmapped opening control")+"</code></p>"+table(["Selected state","Figma variant","Browser evidence"],rows)+"</details>")
    body="<p>Each group lists the source component, route and browser control. Selecting a variant opens its actual browser screenshot. These interaction captures establish the selected state. The page results and nine composed desktop route pairs carry the separate native visual verdicts.</p>"+"".join(groups)
    (OUT/"variant-states.html").write_text(doc("Component and itinerary states",body))

def static_report():
    route_states()
    variant_report()
    data=[]; totals=Counter();pass_rows=[];rev=""
    for n,theme in enumerate(PASS_NAMES,1):
        round_data=[];evidence=[]
        for eng in ENGINES:
            folder=RUN/"matrix"/eng/("round-"+str(n))
            for file in sorted(folder.glob("*/*/result.json")):
                r=read(file);round_data.append(r);rev=r["revision"]
            if (folder/"report.json").exists():evidence.append(local(folder/"report.json",eng))
        data+=round_data
        stats=receipt_stats(round_data)
        pass_rows.append([n,ESC(theme),stats["cases"],stats["native match"],stats["native diff"],stats["match"]+stats["diff"],
            stats["responsive or state QA only"],stats["errors"]," · ".join(evidence) or "In progress"])
    totals=receipt_stats(data)
    latest = {}
    for observation in data:
        key = (observation["engine"], observation["id"], observation["width"])
        latest[key] = observation
    last_counts = receipt_stats(latest.values())
    series=defaultdict(list)
    for r in data:
        for shot in r["captures"]:
            if shot.get("reference"):
                series[(r["engine"],r["id"],r["width"],shot["name"])].append((r["round"],shot["sha256"],shot["ratio"],shot["sameSize"]))
    stability=[]
    for (engine,case,width,section),records in sorted(series.items()):
        hashes={v[1] for v in records}
        stability.append({"engine":engine,"case":case,"width":width,"section":section,"rounds":len(records),"distinctBrowserCaptures":len(hashes),"minimumPixelDifference":min(x[2] for x in records),"maximumPixelDifference":max(x[2] for x in records),"equalDimensionsInEveryRound":all(x[3] for x in records)})
    write("repeat-stability.json",stability)
    complete=sum(p[2]==sum(len(c.get("widths",CONFIG["viewports"])) for c in CASE.values())*2 for p in pass_rows)
    passes='<p>Each numbered round uses fresh browser contexts for the full configured matrix and captures settled pages and sections. All native comparisons use the same size requirement and 1% pixel budget. Each row’s focus identifies a review topic. Motion measurements and fixture assertions have separate evidence.</p>'
    passes+="<p>Native pairs have the approved export on the left and the browser on the right. Different heights are padded to a common canvas for the changed-pixel percentage. Size equality is a separate requirement. Section views include sticky navigation when it is visible to the visitor.</p>"
    passes+=table(["Pass","Review focus","Observations","Whole-state matches","Whole-state differences","All native comparisons","Responsive / interaction captures","Other findings","Run data"],pass_rows)
    verification = RUN / "receipt-verification.json"
    if verification.is_file():
        passes+="<p>"+local(verification,"Final receipt, commit and screenshot coverage")+". Chromium rounds 9–15 and WebKit rounds 12–15 were captured after the local app restarted, using the same production build. The totals exclude the interrupted partial rounds.</p>"
    focus=[("home",390,"page"),("home",1440,"hero"),("our-story",1440,"timeline"),("amani-farmhouse",390,"whats-included"),("dining",390,"dishes"),("eserian-ngorongoro",1440,"lunch-at-olduvai"),("home",390,"hero"),("activities",768,"page"),("amani-safari-lodge",390,"prices"),("lobo-camp-gallery",1440,"gallery"),("route-9",390,"route"),("planner-step-5",390,"page"),("dining",1440,"dishes"),("missing",390,"page"),("restaurant-details",390,"overlay")]
    inspected=[]
    for n,(case,width,scope) in enumerate(focus,1):
        for r in data:
            if (r["round"],r["id"],r["width"])!=(n,case,width):continue
            shot=next((item for item in r["captures"] if item["name"]==scope),None)
            if shot:
                inspected.append([n,case,scope,r["engine"],width,ESC(shot["status"]),f"{shot['ratio']:.2%}" if 'ratio' in shot else "Unpaired",image_links(shot)])
    multi=[row for row in stability if row["rounds"]>1]
    passes+="<p>"+local("repeat-stability.json","Capture hashes and difference ranges across repeat rounds")+" · "+str(sum(row["distinctBrowserCaptures"]==1 for row in multi))+" / "+str(len(multi))+" native scopes with two or more completed captures were byte-identical on every recorded repeat.</p>"
    passes+="<h2>Review examples from each numbered round</h2>"+table(["Pass","Page or state","Section","Browser","Width","Result","Changed pixels","Evidence"],inspected)
    (OUT/"passes.html").write_text(doc("Fifteen screenshot review passes",passes))
    summary_rows=[]
    for spec in CONFIG["cases"]:
        scope=spec.get("referenceLineage","December 28 approved page or overlay")
        grouped=defaultdict(list)
        for r in (r for r in data if r["id"]==spec["id"]):
            frame,unit=native_unit(spec,r["width"])
            full=next((shot for shot in r["captures"] if shot["name"]==(unit or ("route" if spec.get("capturePage",True)==False else "page"))),None)
            if full:grouped[(r["engine"],r["width"])].append((r["round"],full))
        for (engine,width),observed in sorted(grouped.items()):
            shot=observed[-1][1]
            summary_rows.append([spec["id"],spec["route"],scope if shot.get("reference") else "Responsive / interaction only",engine,width,shot.get("figmaNode","") or "",len(observed),sum(s["status"]=="match" for _,s in observed),sum(s["status"]=="diff" for _,s in observed),shot["status"],shot.get("ratio",""),shot.get("expectedSize",""),shot.get("actualSize",""),href(shot["candidate"])])
    with (OUT/"case-results.csv").open("w",newline="") as file:
        writer=csv.writer(file)
        writer.writerow(["State","Route","Reference source","Browser","Width","Node","Rounds","Matched","Differed","Latest verdict","Latest changed pixel ratio","Figma size","Browser size","Latest screenshot"])
        writer.writerows(summary_rows)
    rows=[case_report(c,data) for c in CONFIG["cases"]]
    result_body=table(["Page or state","Route","Figma frame or component","Latest full native state","Section matches / differences, all rounds"],rows)
    body="<p>Local production commit <code>"+ESC(rev)+"</code>. Approved full-frame exports dated 28 December 2026. The native frame gate verifies dimensions and SHA-256 for 46 originals. "+local("drawer-final/production-build.json","Production build and browser versions")+"</p>"
    body+=f'<p class="numbers">{complete} of 15 full rounds · {totals["cases"]:,} route / width / browser observations.</p>'
    body+=f'<p>Counting the latest capture once per browser and native frame, {last_counts["native match"]} whole states met the 1% tolerance and {last_counts["native diff"]} differed. The totals below include repeated captures across numbered rounds.</p>'
    body+=f'<p>At the 1% tolerance, {totals["native match"]:,} whole-state comparisons matched and {totals["native diff"]:,} differed. For individual sections, {totals["section match"]:,} matched and {totals["section diff"]:,} differed. {totals["responsive or state QA only"]:,} screenshots cover widths or states without a paired original. There were {totals["errors"]} other recorded findings.</p>'
    body+=f'<p>Additional desktop references use the nine first-day itinerary components and five archived legacy pages. Itinerary comparisons matched {totals["itinerary component match"]:,} times and differed {totals["itinerary component diff"]:,} times. Archived full pages matched {totals["archive page match"]:,} times and differed {totals["archive page diff"]:,} times. Archived sections matched {totals["archive section match"]:,} times and differed {totals["archive section diff"]:,} times.</p>'
    menu = RUN / "glass-navigation"
    if (menu / "report.json").exists():
        body+="<h2>Main navigation at 1038 px</h2><p>The 58 px glass bar gives each item a 44 px hit area. The shared pill glides for 580 ms through a click from Dining to Activities while the destination fades in over 300 ms. Reduced motion moves it immediately. The frozen Figma screenshots predate this change.</p>"
        body+="<p>Stays opens beneath its desktop trigger. At tablet and phone widths, the drawer keeps the six stays inline and separates the primary links from the secondary destinations. "+" · ".join(local(menu/"webkit"/name,label) for name,label in [("stays-1038.png","Desktop dropdown"),("drawer-768.png","Tablet drawer"),("drawer-stays-768.png","Tablet stays"),("drawer-stays-390.png","Phone stays")])+".</p>"
        access_path = RUN / "menu-accessibility.json"
        if access_path.is_file():
            menu_scans = read(access_path)
            issues = sum(len(scan["violations"]) for scan in menu_scans)
            body+=f"<p>{len(menu_scans)} open-menu accessibility scans, {issues} automated violations. "+local(access_path,"Desktop, tablet and phone results")+".</p>"
        body+="<p>"+" · ".join([local(menu/"chromium/header-1038.png","Annotated-width capture"),local(menu/"chromium/switching.webm","Chromium playback"),local(menu/"webkit/switching.webm","WebKit playback"),local(menu/"report.json","32 checks and sampled positions")])+"</p>"
    body+="<h2>Restaurant turning table</h2><p>"+fig("429:5055")+" desktop · "+fig("640:10000")+" phone · "+local("drawer-final/dishes/report.json","All dish-state comparisons")+"</p>"
    body+="<p>Desktop selections move five separately masked plates between the source variant positions, scales and opacities over 700 ms ease-in-out. Phone selections dissolve over 350 ms ease-out. The mobile selection rail keeps the chosen dish visible. The selected clay button was darkened for text contrast.</p>"
    dish=read(RUN/"dishes/report.json",{"results":[]})["results"]
    dish_rows=[]
    for profile in sorted({(r["engine"],r["width"]) for r in dish}):
        engine,width=profile
        states=[r for r in dish if (r["engine"],r["width"])==profile]
        dish_rows.append([engine,width,sum(r["status"]=="match" for r in states),sum(r["status"]=="diff" for r in states),sum("pixelRatio" not in r for r in states),
            " · ".join(local(RUN/"dishes"/(Path(r["capture"]).with_suffix(".pair.png") if "pixelRatio" in r else Path(r["capture"])),r["state"]) for r in states)])
    body+=table(["Browser","Width","Within 1%","Different","No native width","Five dish states"],dish_rows)
    if (RUN/"dishes/chromium-1146/429-4985.png").exists():body+='<p>'+local("drawer-final/dishes/chromium-1146/429-4985.png","Avocado salad at the annotated 1146 px viewport")+"</p>"
    if (RUN/"dishes/chromium-1440/429-4985.pair.png").exists():body+='<img alt="Figma avocado salad on the left, Chromium on the right" loading="lazy" src="'+href(RUN/"dishes/chromium-1440/429-4985.pair.png")+'">'
    old=ROOT/"reports/rebuild/final-15/chromium/round-15/dining/1440/dishes.png"
    if old.exists():body+="<p>"+local(old,"Previous desktop restaurant section")+" · "+local("drawer-final/motion/chromium-1440/turning-table.webm","Desktop playback")+" · "+local("drawer-final/motion/webkit-390/turning-table.webm","Phone playback")+"</p>"
    original=ROOT/"reports/rebuild/final-15"
    previous=OUT/"preceding-dd581a2"/"matrix"
    chosen=[("dining","dishes"),("dining","reservations"),("our-story","timeline"),("activities","itineraries"),("eserian-ngorongoro","lunch-at-olduvai"),("amani-safari-lodge","lunch-in-the-garden"),("amani-farmhouse","stay-for-dinner"),("amani-lamai-luxury-camp","lunch-with-a-view"),("lobo-luxury-lodge","dinner-on-the-plains"),("lobo-luxury-camp","dinner-in-the-bush"),("restaurant-details","overlay"),("lobo-camp-gallery","gallery")]
    rounds={}
    for r in data:
        if r["engine"]=="chromium":rounds[(r["id"],r["width"])]=r
    changes=[]
    for case,scope in chosen:
        for width in [390,1440]:
            latest=rounds.get((case,width))
            if not latest:continue
            shot=next((c for c in latest["captures"] if c["name"]==scope and c.get("reference")),None)
            if not shot:continue
            history=[]
            for base,n in [(original,15),(previous,1)]:
                where=base/"chromium"/("round-"+str(n))/case/str(width)
                old=next((i for i in read(where/"result.json",{}).get("captures",[]) if i["name"]==scope and i.get("reference")),None)
                if old and Path(old["reference"]).name==Path(shot["reference"]).name and (where/(scope+".pair.png")).is_file():
                    history.append(local(where/(scope+".pair.png"),f"{old['ratio']:.2%}"))
                else:history.append("No like-for-like pair")
            changes.append([case,width,scope,*history,local(Path(shot["candidate"]).with_suffix(".pair.png"),f"{shot['ratio']:.2%}"),ESC(shot["actualSize"])+" / "+ESC(shot["expectedSize"])])
    body+="<h2>Before and after the fixes</h2><p>These Chromium pairs use the same reference filename at each recorded revision. Each percentage links to its comparison. The native dimensions and 1% rule still determine acceptance.</p>"+table(["Page or state","Width","Section","December 28 earlier delivery","Before final map and scene changes","Final build","Final browser / Figma"],changes)
    body+="<h2>Website checks</h2>"
    journey = read(RUN / "journeys/report.json", {"results": []})
    budget = read(RUN / "image-budget.json", {"images": [], "failures": []})
    variants=[read(p) for p in (RUN/"variants").glob("*/*/report.json")]
    variants_total=sum(len(v["results"]) for v in variants);variants_findings=sum(bool(r.get("error")) for v in variants for r in v["results"])
    seo=read(RUN/"seo.json",{"pages":{},"links":[]});bp=read(RUN/"breakpoints.json",{"results":[]})
    edge=read(RUN/"edges/report.json",{"results":[]})["results"]
    profiles=[read(f) for f in sorted((RUN/"accessibility").glob("*.json"))]
    access=[r for profile in profiles for r in profile["results"]]
    map_checks=read(RUN/"map-bounds.json",{"results":[],"failures":[]})
    checks=[
        ["Lint, production build, TypeScript","Logs", " · ".join(local("drawer-final/"+f+".log",f) for f in ("lint","build","typecheck"))],
        ["Browser journeys, accessibility and fixture replies",str(sum(len(r["checks"]) for r in journey["results"]))+" completed groups. "+str(sum(len(r["failures"])+len(r["accessibility"]) for r in journey["results"]))+" failure or accessibility entries.",local("drawer-final/journeys/report.json","Journeys and axe targets")],
        ["Itinerary days, map edges and offscreen labels",f"{sum(len(row['checks']) for row in map_checks['results']):,} route/day/width/browser checks, {len(map_checks['failures'])} findings.",local("drawer-final/map-bounds.json","Selected days and label bounds")],
        ["WCAG A/AA route and state scans",f"{len(access)} observations, {sum(bool(r.get('error')) or bool(r['violations']) for r in access)} with findings.", " · ".join(local(f,f.stem) for f in sorted((RUN/"accessibility").glob("*.json")))],
        ["Hero pause and resume, room photos and rates, FAQ keyboard, drawer reopening",f"{sum(len(r['checks']) for r in edge)} completed checks, {sum(len(r['failures']) for r in edge)} failures.", local("drawer-final/edges/report.json","Interaction edge cases")],
        ["Component and itinerary states",f"{variants_total} browser state checks, {variants_findings} errors. The three Farmhouse table studies have no confirmed opening control.", " · ".join(local(p," / ".join(p.parts[-3:-1])) for p in sorted((RUN/"variants").glob("*/*/report.json")))],
        ["Homepage, menus and fixture recovery","Keyboard, touch and rotation",local("drawer-final/home-functional/results.json","Legacy journey results")],
        ["SEO, crawl protection and 404",f"{len(seo['pages'])} paths. {len(seo['links'])} unresolved internal destinations. Preview noindex. Approved production configuration yields 12 sitemap URLs.", local("drawer-final/seo.json","HTTP metadata")+" · "+local("drawer-final/sitemap-configurations.json","Sitemap gates")],
        ["Delivered images",f"{len(budget['images'])} assets. Largest {max((a['bytes'] for a in budget['images']),default=0):,} bytes. {len(budget['failures'])} at or above the 250,000-byte limit.",local("drawer-final/image-budget.json","Per-image bytes")+" · "+local("drawer-final/browser-health.json","Browsers and delivered media")],
        ["Breakpoint edges, landscape and zoom",f"{len(bp['results'])} browser-width checks. {sum(r['overflow']>0 for r in bp['results'])} horizontal overflows.",local("drawer-final/breakpoints.json","Breakpoints")+" · "+local("drawer-final/zoom/report.json","Chromium 200%")],
    ]
    body+=table(["Check","Observation","Receipt"],checks)
    repeat_path = RUN / "journeys-repeat/report.json"
    if repeat_path.exists():
        repeat_profiles = read(repeat_path)["results"]
        passed = sum(len(profile["checks"]) for profile in repeat_profiles)
        failures = sum(len(profile["failures"]) for profile in repeat_profiles)
        body+=f"<p>Chromium journey repeats completed {passed} groups with {failures} failures. The initial receipts above retain the original timeout details. "+local(repeat_path,"Repeated fixture journeys")+".</p>"
    body+="<h2>Page and state results</h2><p>Select a state to see the actions that produced it, individual section comparisons and native-resolution evidence. Unpaired widths, legacy pages and itinerary states are reported separately from matched originals.</p>"+result_body
    body+="<p>"+local("case-results.csv","Download route and state results by browser and width")+" · "+local("variant-states.html","Room, rate, activity, gallery and itinerary-day screenshots")+"</p>"
    body+="<h2>Reference and launch gaps</h2><p>Whole-page differences remain across the primary pages, including section heights, typography and crops. Mobile component exports and the approved frozen pages sometimes have different layouts. Only verified phone section bounds are paired. The current canvas omits dedicated replacement frames for Contact, Your Route, Privacy, Thank You and the real 404. Their desktop comparisons use the older frozen exports. The nine route selections have current composed desktop component exports and unpaired phone states. The checkout labels its privacy policy a draft. Review and guest photography permissions, rates and Lobo opening details also need business confirmation. Booking and planner fixture success do not verify a production delivery provider or recipient. Physical-handset playback and WebKit system zoom remain open.</p>"
    missing=[c for c in CONFIG["cases"] if not FRAME.get(c["id"],{}).get("frames")]
    body+="<details><summary>States with supplemental desktop references and unpaired phone views</summary>"+table(["Case","Route","Figma node","Reference source"],[[local("cases/"+c["id"]+".html",c["id"]),ESC(c["route"]),fig(c.get("figmaNode")),ESC(c.get("referenceLineage","unpaired"))] for c in missing])+"</details>"
    body+="<p>"+local("routes.json","Routes, browser actions and section sources")+" · "+local("approved-sections.json","Phone crop provenance")+" · "+local("motion-table.csv","Motion inventory")+" · "+local("elements.json","Element comparisons")+"</p>"
    (OUT/"index.html").write_text(doc("Amani Collection verification",body))
    write("summary.json",dict(commit=rev,completedRounds=complete,observations=len(data),counts=totals,latestCounts=last_counts,numberedPasses=pass_rows,originals=46))
    print(complete,"complete rounds;",len(data),"observations;",dict(totals))


if __name__=="__main__":
    if "motion" in sys.argv:motion_table()
    if "elements" in sys.argv:element_report()
    static_report()
