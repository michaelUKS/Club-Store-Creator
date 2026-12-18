"use client";

import { type PointerEvent as ReactPointerEvent, useEffect, useId, useMemo, useRef, useState } from "react";

type Club = { id: string; club_name: string; primary_colour: string; secondary_colour: string; established_year: number | null; badge_url?: string | null };
type Garment = { id: string; product_code: string; brand: string; product_name: string; category: string };
type Generated = { id: string; product_title: string; design_name: string; design_id?: string; primary_colour: string; secondary_colour: string; established_year?: number | null; image_url?: string | null; drawstrings_url?: string | null; print_x?: number; print_y?: number; print_scale?: number; created_at: string; clubs?: { id: string; club_name: string; badge_url?: string | null } | null; catalogue_products?: { product_code: string; product_name: string } | null };
export type Design = { id: string; name: string; strap: string; detail: string };
export const designs: Design[] = [
  { id: "bold-stack", name: "Echo Type", strap: "REPEATED CLUB WORDMARK", detail: "Five bold repeated club-name lines with alternating outline and solid lettering." },
  { id: "archived", name: "Archived", strap: "VINTAGE ARCHIVE WORDMARK", detail: "Tall arched serif lettering with a clean established-year line beneath." },
  { id: "rochdale-heritage", name: "Rochdale Heritage", strap: "CLASSIC FOOTBALL CLUB BADGE", detail: "Traditional collegiate club lettering, founding year and a compact circular monogram." },
  { id: "bay-script", name: "Bay Script", strap: "SCRIPT BACK PRINT", detail: "Oversized elegant club wordmark, flowing script subtitle and a small founding-year crest." },
  { id: "shirt-stripes-badge", name: "Club Colours & Badge", strap: "CHEST STRIPES WITH CENTRED BADGE", detail: "A separate shirt-front design with two horizontal club-colour stripes and the saved club badge centred over them." },
  { id: "badge-only", name: "Large Club Badge", strap: "OVERSIZED CENTRED CLUB CREST", detail: "A standalone large print of the saved club badge, with no stripes, wording or other decoration." },
  { id: "left-chest-badge", name: "Left Chest Badge", strap: "SMALL CLUB BADGE ON LEFT CHEST", detail: "A neat, smaller version of the saved club badge positioned on the left chest." },
  { id: "diagonal-supporter", name: "Diagonal Supporter", strap: "TWO-COLOUR CLUB GRAPHIC TEE", detail: "Bold diagonal club-colour shapes with the saved club name, football club wording and founding year." },
  { id: "spiked-wordmark", name: "Spiked Wordmark", strap: "BLACKLETTER FLAME OUTLINE", detail: "The club name in dramatic blackletter lettering, surrounded by an irregular flame-and-spike outline." },
  { id: "offset-initials", name: "Offset Initials", strap: "LAYERED MULTICOLOUR INITIALS", detail: "Large club initials with deliberately offset, stepped colour layers creating a bold dimensional outline." }
];
const initialClub = { club_name: "", primary_colour: "#142D52", secondary_colour: "#F4F4F0", established_year: "" };

export function DesignArtwork({ design, club, small = false, garmentTone = "unknown" }: { design: Design; club: { club_name: string; primary_colour: string; secondary_colour: string; established_year: string; badge_url?: string | null }; small?: boolean; garmentTone?: "light" | "dark" | "unknown" }) {
  const name = club.club_name.trim() || "YOUR CLUB";
  const initial = name.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 3).toUpperCase() || "FC";
  const inkFor = (colour: string) => {
    const hex = colour.replace("#", "");
    const channels = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    if (garmentTone === "light" && luminance > 0.55) return "#172033";
    if (garmentTone === "dark" && luminance < 0.22) return "#F7F4EC";
    return colour;
  };
  const p = inkFor(club.primary_colour), s = inkFor(club.secondary_colour);
  const year = club.established_year.trim() || "YEAR";
  const svgId = useId();
  const common = { width: "100%", height: "100%", viewBox: "0 0 360 260", role: "img", "aria-label": design.name + " preview" } as const;
  const text = (value: string, x: number, y: number, size: number, fill = p, weight = 800, anchor: "middle" | "start" | "end" = "middle", spacing = 1) => {
    // Estimate rendered width and scale long club names down before they reach
    // the SVG viewBox edge. This preserves natural letter spacing for short copy.
    const maxWidth = anchor === "middle" ? 332 : 292;
    const estimatedWidth = value.length * size * 0.61 + Math.max(0, value.length - 1) * spacing;
    const fittedSize = estimatedWidth > maxWidth ? size * (maxWidth / estimatedWidth) : size;
    return <text x={x} y={y} textAnchor={anchor} fill={fill} fontSize={fittedSize} fontWeight={weight} letterSpacing={spacing} fontFamily="Arial, Helvetica, sans-serif">{value}</text>;
  };
  let art;
  switch (design.id) {
    case "club-classic": art = <>{text("EST. " + year,180,48,13,s,700,"middle",3)}{text(name.toUpperCase(),180,126, name.length>17?24:31,p,900,"middle",.3)}<path d="M55 148 H305" stroke={s} strokeWidth="7"/>{text("FOOTBALL CLUB",180,184,17,p,800,"middle",4)}{text("CLUB GOODS · SUPPORTER RANGE",180,215,9,s,700,"middle",2)}</>; break;
    case "roundel": art = <><circle cx="180" cy="130" r="104" fill="none" stroke={p} strokeWidth="9"/><circle cx="180" cy="130" r="87" fill="none" stroke={s} strokeWidth="3"/>{text(name.toUpperCase(),180,117,name.length>17?15:19,p,900,"middle",1.5)}{text(initial,180,158,36,s,900,"middle",1)}{text("EST. 20XX",180,198,10,p,800,"middle",3)}</>; break;
    case "archived": {
      const archivedYear = year === "YEAR" ? "2023" : year;
      art = <g>
        <defs><path id={svgId + "-arch"} d="M48 143 Q180 8 312 143" /></defs>
        <text fill={p} fontSize={name.length > 18 ? 25 : name.length > 13 ? 34 : 48} textLength={Math.min(270, name.length * (name.length > 18 ? 15 : name.length > 13 ? 20 : 28))} lengthAdjust="spacingAndGlyphs" fontWeight="500" letterSpacing="1.5" fontFamily="Georgia, 'Times New Roman', serif"><textPath href={"#" + svgId + "-arch"} startOffset="50%" textAnchor="middle">{name.toUpperCase()}</textPath></text>
        {text("EST. " + archivedYear,180,183,22,s,700,"middle",4)}
      </g>; break;
    }
    case "rochdale-heritage": {
      const shortYear = (year === "YEAR" ? "1907" : year).slice(-2);
      art = <g>
        {text("THE DALE",180,48,11,s,700,"middle",3)}
        {text(name.toUpperCase(),180,91,name.length>17?27:36,p,900,"middle",1)}
        {text("ASSOCIATION FOOTBALL CLUB",180,116,12,p,800,"middle",1.2)}
        {text("19",103,174,24,p,900,"middle",1)}
        <circle cx="180" cy="160" r="38" fill="none" stroke={p} strokeWidth="3"/>
        <circle cx="180" cy="160" r="31" fill="none" stroke={s} strokeWidth="1.5"/>
        {text(initial,180,168,24,p,900,"middle",0)}
        {text(shortYear,257,174,24,p,900,"middle",1)}
        {text("UNITED KINGDOM",180,222,9,s,700,"middle",3)}
      </g>; break;
    }
    case "diagonal-supporter": {
      const displayName = name.toUpperCase();
      const nameSize = displayName.length > 20 ? 19 : displayName.length > 15 ? 23 : displayName.length > 10 ? 28 : 34;
      art = <g>
        <path d="M12 154 L122 47 L163 71 L53 178 Z" fill={s}/>
        <path d="M58 212 L219 55 L264 81 L103 238 Z" fill={p}/>
        <path d="M177 211 L292 99 L339 126 L224 238 Z" fill={s}/>
        <path d="M22 184 L136 74 L160 88 L46 198 Z" fill={p}/>
        <path d="M0 229 L360 229" stroke="#111111" strokeWidth="1.5" opacity=".65"/>
        {text("EST. " + (year === "YEAR" ? "YOUR YEAR" : year),180,42,11,"#D71920",800,"middle",3)}
        <path d="M18 99 H342" stroke="#111111" strokeWidth="1.5" opacity=".8"/>
        <path d="M18 104 H342" stroke="#111111" strokeWidth=".8" opacity=".6"/>
        {text(displayName,180,137,nameSize,"#D71920",900,"middle",.2)}
        {text("FOOTBALL CLUB",180,177,16,"#D71920",900,"middle",3)}
        {text("SUPPORT YOUR CLUB",180,211,9,"#D71920",800,"middle",2.4)}
        <circle cx="315" cy="204" r="17" fill="#111111"/>
        {text(initial.slice(0,2),315,209,12,"#D71920",900,"middle",0)}
      </g>; break;
    }
    case "spiked-wordmark": {
      const word = name.toUpperCase();
      const fitted = Math.min(300, word.length * 25);
      art = <g>
        <path d="M24 91 L12 70 L39 75 L54 49 L75 66 L95 34 L116 63 L143 43 L159 67 L181 31 L201 65 L224 43 L242 67 L265 39 L281 66 L310 51 L303 78 L340 70 L324 99 L345 121 L319 135 L337 157 L306 165 L314 191 L282 184 L265 215 L243 195 L222 222 L203 197 L180 226 L160 198 L136 220 L119 193 L93 214 L78 186 L48 199 L53 171 L20 166 L39 145 L14 127 L39 111 Z" fill="none" stroke={p} strokeWidth="3.2" strokeLinejoin="round"/>
        <path d="M42 96 L31 81 L57 87 L72 62 L91 81 L109 52 L128 79 L151 61 L166 84 L181 56 L199 82 L221 62 L239 85 L260 58 L276 85 L307 72 L294 101 L319 116 L296 133 L314 151 L284 160 L292 179 L266 174 L246 197 L228 178 L208 203 L187 179 L166 204 L148 179 L125 199 L109 174 L84 191 L85 164 L55 158 L69 139 L47 124 L69 109 Z" fill="none" stroke={p} strokeWidth="1.25" opacity=".8" strokeLinejoin="round"/>
        <text x="180" y="151" textAnchor="middle" fill={p} stroke={garmentTone === "dark" ? "#F7F4EC" : "none"} strokeWidth=".35" paintOrder="stroke" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="900" fontSize={word.length > 15 ? 34 : word.length > 11 ? 43 : 54} textLength={fitted} lengthAdjust="spacingAndGlyphs" letterSpacing="-1.2">{word}</text>
      </g>; break;
    }
    case "offset-initials": {
      const letters = initial || "FC";
      const fitted = Math.min(278, letters.length * 83);
      const layers = [
        { colour: "#7026A8", dx: 19, dy: 28 },
        { colour: "#E12C86", dx: 15, dy: 22 },
        { colour: "#1768C5", dx: 11, dy: 16 },
        { colour: "#18A66A", dx: 7, dy: 10 },
        { colour: "#F1D52B", dx: 3, dy: 4 }
      ];
      art = <g transform="rotate(-2 180 130)">
        {layers.map((layer, index) => <text key={index} x={180 + layer.dx} y={151 + layer.dy} textAnchor="middle" fill={layer.colour} fontFamily="Arial Black, Impact, Arial, sans-serif" fontWeight="1000" fontSize="104" textLength={fitted} lengthAdjust="spacingAndGlyphs" stroke={layer.colour} strokeWidth="2">{letters}</text>)}
        <text x="180" y="151" textAnchor="middle" fill="#F04A32" fontFamily="Arial Black, Impact, Arial, sans-serif" fontWeight="1000" fontSize="104" textLength={fitted} lengthAdjust="spacingAndGlyphs" stroke="#F04A32" strokeWidth="1.5">{letters}</text>
      </g>; break;
    }
    case "badge-only":
    case "left-chest-badge": { art = <g />; break; }
    case "shirt-stripes-badge": {
      art = <g>
        <path d="M10 109 C82 104 278 104 350 109 L350 123 C278 118 82 118 10 123 Z" fill={p}/>
        <path d="M10 127 C82 122 278 122 350 127 L350 141 C278 136 82 136 10 141 Z" fill={s}/>
        <circle cx="180" cy="125" r="30" fill="#FFFFFF"/>
        <circle cx="180" cy="125" r="30" fill="none" stroke={p} strokeWidth="3.5"/>
        <circle cx="180" cy="125" r="25" fill="none" stroke={s} strokeWidth="2"/>
      </g>; break;
    }
    case "bay-script": {
      const bayName = name.toUpperCase();
      art = <g>
        <text x="180" y="105" textAnchor="middle" fill={p} fontSize={bayName.length>12?48:62} textLength={Math.min(322, bayName.length * (bayName.length>12?29:37))} lengthAdjust="spacingAndGlyphs" fontWeight="400" letterSpacing="1" fontFamily="Georgia, 'Times New Roman', serif">{bayName}</text>
        <text x="180" y="145" textAnchor="middle" fill={p} fontSize="31" fontStyle="italic" fontWeight="500" fontFamily="'Brush Script MT', 'Segoe Script', cursive">Football Club</text>
        {text("SINCE " + (year === "YEAR" ? "2024" : year),180,174,11,p,700,"middle",3)}
        <circle cx="180" cy="216" r="22" fill="none" stroke={p} strokeWidth="1.8"/>
        <circle cx="180" cy="216" r="17" fill="none" stroke={s} strokeWidth="1"/>
        {text(initial.slice(0,2),180,220,13,p,800,"middle",0)}
      </g>; break;
    }
    case "varsity": art = <><path d="M38 43 H322 V216 H38 Z" fill="none" stroke={p} strokeWidth="5"/><path d="M48 53 H312 V206 H48 Z" fill="none" stroke={s} strokeWidth="2"/>{text(initial,180,151,90,p,900,"middle",0)}{text(name.toUpperCase(),180,183,name.length>17?12:16,s,900,"middle",1.5)}{text("ATHLETIC DEPT. · 01",180,200,9,p,800,"middle",2)}</>; break;
    case "heritage": art = <>{text("THE",180,52,13,s,700,"middle",5)}{text(name.toUpperCase(),180,111,name.length>17?22:30,p,900,"middle",.5)}<path d="M75 132 H285" stroke={p} strokeWidth="2"/>{text("FOUNDED ON PRIDE",180,166,14,s,800,"middle",2)}{text("COMMUNITY · PASSION · PRIDE",180,196,9,p,700,"middle",1.5)}</>; break;
    case "minimal": art = <><rect x="36" y="67" width="9" height="93" rx="3" fill={s}/>{text(name.toUpperCase(),64,105,name.length>18?19:25,p,900,"start",.3)}<path d="M64 124 H270" stroke={s} strokeWidth="4"/>{text("CLUB GOODS",64,151,11,p,800,"start",3)}</>; break;
    case "colour-block": art = <><rect x="25" y="43" width="310" height="174" rx="4" fill={p}/><path d="M25 168 L335 75 V217 H25 Z" fill={s}/>{text(name.toUpperCase(),180,121,name.length>16?22:29,p===s?"#FFFFFF":(s===p?"#FFFFFF":s),900,"middle",.5)}{text("ONE CLUB · ONE FAMILY",180,190,13,p,900,"middle",2)}</>; break;
    case "established": art = <>{text("ESTABLISHED",180,55,14,s,800,"middle",5)}{text(year,180,151,year.length > 4 ? 54 : 82,p,900,"middle",1)}<path d="M105 180 H255" stroke={p} strokeWidth="4"/>{text("FOOTBALL CLUB",180,211,12,s,800,"middle",3)}</>; break;
    case "community": art = <>{text("MORE THAN",180,62,18,s,900,"middle",4)}{text("A CLUB",180,108,38,p,900,"middle",2)}{text(name.toUpperCase(),180,157,name.length>18?19:25,s,900,"middle",.5)}{text("BUILT BY THE COMMUNITY",180,195,10,p,800,"middle",2)}</>; break;
    default: art = <><text x="180" y="158" textAnchor="middle" fill={s} fontSize="116" fontWeight="900" fontFamily="Arial, Helvetica, sans-serif">{initial}</text>{text(name.toUpperCase(),180,190,name.length>18?16:21,p,900,"middle",1)}{text("CLUB GOODS",180,216,10,s,800,"middle",3)}</>;
  }
  return <div className="design-artwork-wrap">
    <svg {...common} className={small ? "design-art design-art-small" : "design-art"} filter={small ? `url(#${svgId}-fabric-print)` : undefined}>
      <defs>
        <filter id={svgId + "-fabric-print"} x="-3%" y="-3%" width="106%" height="106%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="2" seed="8" result="fabricGrain"/>
          <feDisplacementMap in="SourceGraphic" in2="fabricGrain" scale="0.65" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </defs>
      {art}
    </svg>
    {(design.id === "shirt-stripes-badge" || design.id === "badge-only" || design.id === "left-chest-badge") && club.badge_url && <img className={design.id === "shirt-stripes-badge" ? "design-artwork-badge" : "design-artwork-badge design-artwork-badge-only"} src={club.badge_url} alt="" draggable={false} onError={event => { event.currentTarget.style.display = "none"; }} />}
    {(design.id === "badge-only" || design.id === "left-chest-badge") && !club.badge_url && <div className="design-artwork-badge-placeholder">Upload a club badge to preview this design</div>}
  </div>;
}

export function ClubStudio() {
  const [activeTab, setActiveTab] = useState<"design" | "garment">("design");
  const [clubs, setClubs] = useState<Club[]>([]);
  const [garments, setGarments] = useState<Garment[]>([]);
  const [generated, setGenerated] = useState<Generated[]>([]);
  const [club, setClub] = useState(initialClub);
  const [editingId, setEditingId] = useState("");
  const [selectedClubId, setSelectedClubId] = useState("");
  const [selectedDesigns, setSelectedDesigns] = useState<string[]>(designs.map(design => design.id));
  const [selectedGarments, setSelectedGarments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [badgeFile, setBadgeFile] = useState<File | null>(null);
  const [badgeUrl, setBadgeUrl] = useState<string | null>(null);
  const [uploadingBadge, setUploadingBadge] = useState(false);
  const badgeUploadController = useRef<AbortController | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [hoodieBaseFile, setHoodieBaseFile] = useState<File | null>(null);
  const [drawstringsFile, setDrawstringsFile] = useState<File | null>(null);
  const [uploadingLayers, setUploadingLayers] = useState(false);
  const [hoodieColourName, setHoodieColourName] = useState("White");
  const [hoodieColour, setHoodieColour] = useState("#DFE4EC");
  const [hoodieColourPreview, setHoodieColourPreview] = useState("");
  const [savingHoodieColour, setSavingHoodieColour] = useState(false);
  const [savedHoodieColours, setSavedHoodieColours] = useState<{ name: string; hex: string; url: string }[]>([]);

  async function load(preferredClubId?: string) {
    setLoading(true);
    try {
      const badgeClubId = preferredClubId || selectedClubId;
      const endpoint = badgeClubId ? "/api/club-studio?club_id=" + encodeURIComponent(badgeClubId) : "/api/club-studio";
      const response = await fetch(endpoint, { cache: "no-store" });
      const data = await response.json() as { clubs?: Club[]; garments?: Garment[]; generated?: Generated[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Could not load club studio.");
      setClubs(data.clubs ?? []); setGarments(data.garments ?? []); setGenerated(data.generated ?? []);
      const preferred = preferredClubId || selectedClubId;
      const chosen = data.clubs?.find(c => c.id === preferred) || (!preferred ? data.clubs?.[0] : undefined);
      if (chosen) { setSelectedClubId(chosen.id); if (preferredClubId || !editingId || editingId === chosen.id) { setEditingId(chosen.id); setClub({ club_name: chosen.club_name, primary_colour: chosen.primary_colour, secondary_colour: chosen.secondary_colour, established_year: chosen.established_year ? String(chosen.established_year) : "" }); setBadgeUrl(chosen.badge_url ?? null); setBadgeFile(null); } }
      if (!selectedGarments.length && data.garments?.length) setSelectedGarments(data.garments.filter(g => ["AT001","GD57"].includes(g.product_code)).map(g => g.product_code));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load club studio."); }
    finally { setLoading(false); }
  }
  useEffect(() => {
    if (!uploadingBadge) return;
    // Independent component-level failsafe: even if the request promise or its
    // own timeout path gets stuck, the UI must never remain in Uploading state.
    const watchdog = window.setTimeout(() => {
      setUploadingBadge(false);
      setError("Badge upload was stopped after 30 seconds. No successful upload was confirmed.");
    }, 30000);
    return () => window.clearTimeout(watchdog);
  }, [uploadingBadge]);

  useEffect(() => { void load(); }, []);

  const previewClub = useMemo(() => club, [club]);
  function chooseClub(id: string) {
    setSelectedClubId(id);
    const found = clubs.find(c => c.id === id);
    if (found) { setEditingId(found.id); setClub({ club_name: found.club_name, primary_colour: found.primary_colour, secondary_colour: found.secondary_colour, established_year: found.established_year ? String(found.established_year) : "" }); setBadgeUrl(found.badge_url ?? null); setBadgeFile(null); }
    else { setEditingId(""); setClub(initialClub); setBadgeUrl(null); setBadgeFile(null); }
    setMessage(""); setError("");
    if (id) void load(id);
  }
  async function saveClub() {
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/club-studio", { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(20000), body: JSON.stringify({ action: "save_club", ...(editingId ? { id: editingId } : {}), ...club }) });
      const data = await response.json() as { club?: Club; error?: string };
      if (!response.ok || !data.club) throw new Error(data.error || "Could not save club.");
      setEditingId(data.club.id); setSelectedClubId(data.club.id); setMessage("Club details saved."); await load(data.club.id);
    } catch (e) { setError(e instanceof Error && e.name === "TimeoutError" ? "Saving the club took too long. Please try again." : e instanceof Error ? e.message : "Could not save club."); }
    finally { setSaving(false); }
  }
  async function uploadClubBadge() {
    // Keep the control usable even if an earlier request leaves the UI in a
    // pending state: pressing it again cancels that request and unlocks the form.
    if (uploadingBadge) {
      badgeUploadController.current?.abort();
      badgeUploadController.current = null;
      setUploadingBadge(false);
      setError("Badge upload cancelled. You can try again.");
      return;
    }
    if (!editingId) { setError("Save the club details before uploading its badge."); return; }
    if (!badgeFile) { setError("Choose a PNG badge first."); return; }
    if (badgeFile.type !== "image/png" || !badgeFile.name.toLowerCase().endsWith(".png")) { setError("Please choose a PNG image."); return; }
    if (badgeFile.size < 8 || badgeFile.size > 5 * 1024 * 1024) { setError("The badge must be a valid PNG no larger than 5 MB."); return; }
    setUploadingBadge(true); setError(""); setMessage("");
    const controller = new AbortController();
    badgeUploadController.current = controller;
    let timeoutId: number | undefined;
    try {
      // Send the PNG as the raw request body. This avoids multipart parsing in
      // the Worker route, which was the last step before Storage that could stall.
      const uploadRequest = (async () => {
        const response = await fetch("/api/club-studio/badge", {
          method: "POST",
          headers: { "Content-Type": "image/png", "x-club-id": editingId },
          body: badgeFile,
          signal: controller.signal,
          cache: "no-store"
        });
        const data = await response.json() as { badge_url?: string; error?: string; stage?: string };
        if (!response.ok || !data.badge_url) {
          throw new Error(data.error || (data.stage ? "Badge upload stopped at " + data.stage + "." : "Could not upload club badge."));
        }
        return data.badge_url;
      })();
      const badgeUrl = await Promise.race([
        uploadRequest,
        new Promise<never>((_, reject) => {
          timeoutId = window.setTimeout(() => {
            controller.abort();
            reject(new Error("Badge upload exceeded 25 seconds. The request was cancelled and no success was reported."));
          }, 25000);
        })
      ]);
      setBadgeUrl(badgeUrl); setBadgeFile(null); setMessage("Club badge uploaded.");
      setClubs(current => current.map(item => item.id === editingId ? { ...item, badge_url: badgeUrl } : item));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not upload club badge.");
    } finally {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      if (badgeUploadController.current === controller) badgeUploadController.current = null;
      setUploadingBadge(false);
    }
  }
  function toggleDesign(id: string) { setSelectedDesigns(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id]); }
  function toggleGarment(code: string) { setSelectedGarments(current => current.includes(code) ? current.filter(x => x !== code) : [...current, code]); }
  function placementFor(item: Generated) { const defaults = item.design_id === "left-chest-badge" ? { x: 39, y: 31, scale: 20 } : { x: 50, y: 31, scale: item.design_id === "shirt-stripes-badge" ? 78 : 42 }; return placementDrafts[item.id] ?? { x: item.print_x ?? defaults.x, y: item.print_y ?? defaults.y, scale: item.print_scale ?? defaults.scale }; }
  const [placementDrafts, setPlacementDrafts] = useState<Record<string, { x: number; y: number; scale: number }>>({});
  const dragOffsets = useRef<Record<string, { x: number; y: number }>>({});
  const resizeOffsets = useRef<Record<string, { startX: number; startScale: number; stageWidth: number }>>({});
  function startDragging(item: Generated, event: ReactPointerEvent<HTMLDivElement>) { if (event.button !== 0) return; const stage = event.currentTarget.parentElement; if (!stage) return; const rect = stage.getBoundingClientRect(); const placement = placementFor(item); dragOffsets.current[item.id] = { x: ((event.clientX - rect.left) / rect.width) * 100 - placement.x, y: ((event.clientY - rect.top) / rect.height) * 100 - placement.y }; event.currentTarget.setPointerCapture(event.pointerId); }
  function startResizing(item: Generated, event: ReactPointerEvent<HTMLSpanElement>) { if (event.button !== 0) return; event.preventDefault(); event.stopPropagation(); const stage = event.currentTarget.parentElement?.parentElement; if (!stage) return; const placement = placementFor(item); resizeOffsets.current[item.id] = { startX: event.clientX, startScale: placement.scale, stageWidth: stage.getBoundingClientRect().width }; event.currentTarget.setPointerCapture(event.pointerId); }
  function dragDesign(item: Generated, event: ReactPointerEvent<HTMLDivElement>) { const stage = event.currentTarget.parentElement; if (!stage) return; const rect = stage.getBoundingClientRect(); const offset = dragOffsets.current[item.id] ?? { x: 0, y: 0 }; const x = Math.max(20, Math.min(80, ((event.clientX - rect.left) / rect.width) * 100 - offset.x)); const y = Math.max(12, Math.min(75, ((event.clientY - rect.top) / rect.height) * 100 - offset.y)); const current = placementFor(item); setPlacementDrafts(all => ({ ...all, [item.id]: { ...current, x, y } })); }
  function resizeDesign(item: Generated, event: ReactPointerEvent<HTMLDivElement>) { const offset = resizeOffsets.current[item.id]; if (!offset) return; const delta = ((event.clientX - offset.startX) / offset.stageWidth) * 100; const scale = Math.max(15, Math.min(80, offset.startScale + delta)); const current = placementFor(item); setPlacementDrafts(all => ({ ...all, [item.id]: { ...current, scale } })); }
  async function savePlacement(item: Generated) { const placement = placementFor(item); const productCode = item.catalogue_products?.product_code; if (!productCode) { setError("Could not identify the garment for this template."); return; } setSaving(true); setError(""); setMessage(""); try { const response = await fetch("/api/club-studio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "save_template_placement", product_id: item.id, ...placement }) }); const data = await response.json() as { error?: string }; if (!response.ok) throw new Error(data.error || "Could not save template placement."); setGenerated(all => all.map(row => row.design_id === item.design_id && row.catalogue_products?.product_code === productCode ? { ...row, print_x: placement.x, print_y: placement.y, print_scale: placement.scale } : row)); setPlacementDrafts(all => { const next = { ...all }; for (const row of generated) if (row.design_id === item.design_id && row.catalogue_products?.product_code === productCode) delete next[row.id]; return next; }); setMessage("Template placement saved. It will be used for every product made with this design and garment."); } catch (e) { setError(e instanceof Error ? e.message : "Could not save template placement."); } finally { setSaving(false); } }
  function imageSize(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => { URL.revokeObjectURL(url); resolve({ width: image.naturalWidth, height: image.naturalHeight }); };
      image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("One of the selected files is not a readable image.")); };
      image.src = url;
    });
  }
  const hoodieMaster = generated.find(item => item.catalogue_products?.product_code === "GD57" && item.image_url);
  const hoodieMasterUrl = hoodieMaster?.image_url ?? "";
  const hoodieStringsUrl = hoodieMaster?.drawstrings_url ?? "";
  function recolourHoodie(sourceUrl: string, hex: string, stringsUrl: string): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
          const context = canvas.getContext("2d", { willReadFrequently: true });
          if (!context) throw new Error("Could not prepare the hoodie image.");
          context.drawImage(image, 0, 0);
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
          const target = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
          for (let i = 0; i < pixels.data.length; i += 4) {
            const r = pixels.data[i], g = pixels.data[i + 1], b = pixels.data[i + 2], alpha = pixels.data[i + 3];
            if (!alpha) continue;
            const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            const min = Math.min(r, g, b);
            if (light > 190 && min > 165) continue;
            // Use a nonlinear tonal response rather than a flat tint. The source
            // photograph's darkest folds stay dark while lit fabric and highlights
            // rise naturally, retaining the original garment's photographic detail.
            const tonal = Math.pow(light / 255, 0.78);
            const brightness = 0.10 + tonal * 1.48;
            pixels.data[i] = Math.min(255, Math.round(target[0] * brightness));
            pixels.data[i + 1] = Math.min(255, Math.round(target[1] * brightness));
            pixels.data[i + 2] = Math.min(255, Math.round(target[2] * brightness));
          }
          context.putImageData(pixels, 0, 0);
          const exportImage = () => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not export the recoloured hoodie image.")), "image/webp", 0.96);
          const strings = new Image();
          strings.crossOrigin = "anonymous";
          strings.onload = () => {
            context.drawImage(strings, 0, 0, canvas.width, canvas.height);
            const cordPixels = context.getImageData(0, 0, canvas.width, canvas.height);
            for (let i = 0; i < cordPixels.data.length; i += 4) {
              const alpha = cordPixels.data[i + 3];
              if (!alpha) continue;
              const r = cordPixels.data[i], g = cordPixels.data[i + 1], b = cordPixels.data[i + 2];
              const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
              const min = Math.min(r, g, b);
              if (light > 190 && min > 165) continue;
              // Match the hoodie fabric's shadow/highlight response on the cords.
              const tonal = Math.pow(light / 255, 0.78);
              const isNearWhite = target[0] > 220 && target[1] > 220 && target[2] > 220;
              // Dark source cords need a much higher tonal floor when recoloured
              // white; otherwise black source pixels stay charcoal grey.
              const brightness = isNearWhite ? 0.68 + tonal * 0.65 : 0.10 + tonal * 1.48;
              cordPixels.data[i] = Math.min(255, Math.round(target[0] * brightness));
              cordPixels.data[i + 1] = Math.min(255, Math.round(target[1] * brightness));
              cordPixels.data[i + 2] = Math.min(255, Math.round(target[2] * brightness));
            }
            context.putImageData(cordPixels, 0, 0);
            exportImage();
          };
          strings.onerror = () => reject(new Error("Could not load the separate drawstrings layer. Please re-upload the hoodie layers."));
          strings.src = stringsUrl;
        } catch (error) { reject(error); }
      };
      image.onerror = () => reject(new Error("Could not load the black hoodie master image for recolouring. Please check the image is available."));
      image.src = sourceUrl;
    });
  }
  useEffect(() => {
    if (!hoodieMasterUrl || !hoodieStringsUrl) { setHoodieColourPreview(""); return; }
    let objectUrl = "";
    let cancelled = false;
    void recolourHoodie(hoodieMasterUrl, hoodieColour, hoodieStringsUrl).then(blob => {
      if (cancelled) return;
      objectUrl = URL.createObjectURL(blob);
      setHoodieColourPreview(objectUrl);
    }).catch(() => setHoodieColourPreview(""));
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [hoodieMasterUrl, hoodieStringsUrl, hoodieColour]);
  async function saveHoodieColour() {
    if (!hoodieMasterUrl) { setError("Create a GD57 hoodie product first so the black master template is available."); return; }
    if (!hoodieStringsUrl) { setError("Upload the separate transparent drawstrings layer first. This keeps the cords independent from the hoodie colour."); return; }
    if (!hoodieColourName.trim()) { setError("Enter a name for this hoodie colour."); return; }
    setSavingHoodieColour(true); setError(""); setMessage("");
    try {
      const blob = await recolourHoodie(hoodieMasterUrl, hoodieColour, hoodieStringsUrl);
      const form = new FormData();
      form.append("image", new File([blob], "hoodie-colour.webp", { type: "image/webp" }));
      form.append("colour_name", hoodieColourName.trim());
      form.append("hex", hoodieColour);
      const response = await fetch("/api/club-studio/garment-colours", { method: "POST", body: form });
      const data = await response.json() as { error?: string; message?: string; image_url?: string; colour_name?: string; hex?: string };
      if (!response.ok || !data.image_url) throw new Error(data.error || "Could not save the hoodie colour.");
      setSavedHoodieColours(current => [...current.filter(item => item.name.toLowerCase() !== (data.colour_name ?? hoodieColourName).toLowerCase()), { name: data.colour_name ?? hoodieColourName, hex: data.hex ?? hoodieColour, url: data.image_url! }]);
      setMessage(data.message || "Hoodie colour template saved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save the hoodie colour."); }
    finally { setSavingHoodieColour(false); }
  }

  async function uploadHoodieLayers() {
    if (!hoodieBaseFile || !drawstringsFile) { setError("Choose both hoodie images before uploading."); return; }
    setUploadingLayers(true); setError(""); setMessage("");
    try {
      const [baseSize, cordsSize] = await Promise.all([imageSize(hoodieBaseFile), imageSize(drawstringsFile)]);
      if (baseSize.width !== cordsSize.width || baseSize.height !== cordsSize.height) {
        throw new Error(`The images must have identical dimensions. Hoodie: ${baseSize.width}×${baseSize.height}; drawstrings: ${cordsSize.width}×${cordsSize.height}.`);
      }
      const form = new FormData();
      form.append("base_image", hoodieBaseFile);
      form.append("drawstrings_image", drawstringsFile);
      const response = await fetch("/api/club-studio/garment-layers", { method: "POST", body: form });
      const data = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(data.error || "Could not upload the hoodie layers.");
      setMessage(data.message || "Hoodie layers uploaded. Refresh the studio to preview them.");
      setHoodieBaseFile(null); setDrawstringsFile(null);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not upload the hoodie layers."); }
    finally { setUploadingLayers(false); }
  }

  async function createProducts() {
    if (!selectedClubId) { setError("Save the club details first."); return; }
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/club-studio", { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(30000), body: JSON.stringify({ action: "create_products", club_id: selectedClubId, design_ids: selectedDesigns, product_codes: selectedGarments }) });
      const data = await response.json() as { products?: Generated[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Could not create products.");
      setMessage((data.products?.length ?? 0) + " product design(s) created."); await load();
    } catch (e) { setError(e instanceof Error && e.name === "TimeoutError" ? "Creating these designs took too long. Please try again." : e instanceof Error ? e.message : "Could not create products."); }
    finally { setSaving(false); }
  }

  return <section className="club-studio-page">
    <div className="catalogue-heading"><div><p className="eyebrow">WORKSPACE · DESIGN STUDIO</p><h1>Club design studio</h1><p className="muted">Set up a club identity, choose a design and apply it to your blank garments.</p></div><a className="button button-secondary" href="/dashboard">Dashboard</a></div>
    <div className="studio-tab-bar" role="tablist" aria-label="Studio workspace">
      <button type="button" role="tab" aria-selected={activeTab === "design"} className={activeTab === "design" ? "studio-tab active" : "studio-tab"} onClick={() => setActiveTab("design")}>Design studio</button>
      <button type="button" role="tab" aria-selected={activeTab === "garment"} className={activeTab === "garment" ? "studio-tab active" : "studio-tab"} onClick={() => setActiveTab("garment")}>Garment setup</button>
    </div>
    {activeTab === "design" && <>
    <div className="studio-columns">
      <section className="studio-panel club-identity-panel">
        <div className="manager-card-heading"><div><p className="eyebrow">STEP 01</p><h2>Club details</h2></div><span className="manager-step">01</span></div>
        <label className="studio-label">Saved clubs<select value={selectedClubId} onChange={e => chooseClub(e.target.value)}><option value="">＋ Create a new club</option>{clubs.map(c => <option key={c.id} value={c.id}>{c.club_name}</option>)}</select></label>
        <label className="studio-label">Club name<input value={club.club_name} onChange={e => setClub({ ...club, club_name: e.target.value })} placeholder="e.g. Bonnyrigg Rose" maxLength={100}/></label>
        <div className="studio-label club-badge-field"><span>Club badge (PNG)</span>
          <div className="club-badge-upload-row">
            <div className="club-badge-preview">{badgeUrl ? <img src={badgeUrl} alt={club.club_name + " badge"}/> : <span>No badge uploaded</span>}</div>
            <div className="club-badge-upload-controls">
              <input type="file" accept="image/png,.png" onChange={e => { const file = e.target.files?.[0] ?? null; setUploadingBadge(false); setBadgeFile(file); setMessage(""); if (!file) { setError(""); return; } if (file.type !== "image/png" || !file.name.toLowerCase().endsWith(".png")) { setError("Please choose a PNG image."); return; } if (file.size < 8 || file.size > 5 * 1024 * 1024) { setError("This badge is " + (file.size / (1024 * 1024)).toFixed(2) + " MB. The maximum is 5 MB. Please choose a smaller PNG."); return; } setError(""); }}/>
              <small>Transparent PNG recommended · maximum 5 MB</small>
              <button className="button button-secondary" type="button" onClick={() => void uploadClubBadge()}>{uploadingBadge ? "Cancel upload" : "Upload badge"}</button>
              {error && <p className="form-message form-error" role="alert">{error}</p>}
              {message && <p className="form-message form-success" role="status">{message}</p>}
              {!editingId && <small>Save the club details first to enable badge upload.</small>}
            </div>
          </div>
        </div>
        <label className="studio-label">Established year<input type="number" inputMode="numeric" min="1800" max="2100" step="1" value={club.established_year} onChange={e => setClub({ ...club, established_year: e.target.value })} placeholder="e.g. 1881"/></label>
        <div className="studio-colour-fields">
          <label className="studio-label">Primary colour<div className="colour-input-row"><input type="color" value={club.primary_colour} onChange={e => setClub({ ...club, primary_colour: e.target.value })}/><input value={club.primary_colour} onChange={e => setClub({ ...club, primary_colour: e.target.value })} maxLength={7}/></div></label>
          <label className="studio-label">Secondary colour<div className="colour-input-row"><input type="color" value={club.secondary_colour} onChange={e => setClub({ ...club, secondary_colour: e.target.value })}/><input value={club.secondary_colour} onChange={e => setClub({ ...club, secondary_colour: e.target.value })} maxLength={7}/></div></label>
        </div>
        <div className="club-colour-preview"><span style={{background:club.primary_colour}}/><span style={{background:club.secondary_colour}}/><small>Club colour palette</small></div>
        <button className="button button-primary studio-save-button" type="button" disabled={saving || !club.club_name.trim()} onClick={() => void saveClub()}>{saving ? "Saving…" : editingId ? "Update club details" : "Save club details"}</button>
      </section>
      <section className="studio-panel studio-preview-panel">
        <div className="manager-card-heading"><div><p className="eyebrow">LIVE PREVIEW</p><h2>{club.club_name || "Your club"} identity</h2></div><span className="manager-step">PREVIEW</span></div>
        <div className="studio-preview-banner">{badgeUrl && <img className="studio-club-badge" src={badgeUrl} alt="" />}<span className="studio-preview-label">CLUB COLOURS</span><div><span style={{background:club.primary_colour}}/><span style={{background:club.secondary_colour}}/></div><strong>{club.club_name || "CLUB NAME"}</strong></div>
        <p className="studio-preview-note">Your club name and colours update the templates below instantly.</p>
      </section>
    </div>

    </>}

    {activeTab === "garment" && <>
        <section className="studio-section hoodie-colour-creator">
      <div className="studio-section-heading"><div><p className="eyebrow">GARMENT COLOUR TOOL</p><h2>Create a hoodie colour</h2><p className="muted">Recolour the black GD57 master photograph while retaining its fabric shading and texture. Drawstrings remain a separate layer.</p></div></div>
      <div className="hoodie-colour-layout">
        <div className="hoodie-colour-preview">{hoodieColourPreview ? <img src={hoodieColourPreview} alt={hoodieColourName + " hoodie preview"} /> : <p>{!hoodieMasterUrl ? "Create a GD57 hoodie product first to load the black master template." : !hoodieStringsUrl ? "Upload the separate transparent drawstrings layer above before creating colour variants." : "Preparing colour preview…"}</p>}</div>
        <div className="hoodie-colour-controls">
          <label className="studio-label">Colour name<input value={hoodieColourName} onChange={e => setHoodieColourName(e.target.value)} maxLength={40} placeholder="e.g. Navy"/></label>
          <label className="studio-label hoodie-colour-wheel">Choose hoodie colour<input type="color" value={hoodieColour} onChange={e => setHoodieColour(e.target.value)}/><span className="hoodie-hex-value">{hoodieColour.toUpperCase()}</span></label>
          <button className="button button-primary" type="button" disabled={savingHoodieColour || !hoodieMasterUrl || !hoodieStringsUrl || !hoodieColourPreview || !hoodieColourName.trim()} onClick={() => void saveHoodieColour()}>{savingHoodieColour ? "Saving colour…" : "Save as product colour template"}</button>
          <p className="studio-footnote">Saving creates a permanent WebP image in the GD57 product-catalogue folder. The original black master is never overwritten.</p>
          {savedHoodieColours.length > 0 && <div className="saved-hoodie-colours"><strong>Colours saved in this session</strong><div>{savedHoodieColours.map(item => <span key={item.name} title={item.name} style={{background:item.hex}} />)}</div></div>}
        </div>
      </div>
    </section>

    <section className="studio-section hoodie-layer-upload">
      <div className="studio-section-heading"><div><p className="eyebrow">GARMENT IMAGE SETUP</p><h2>GD57 hoodie layers</h2><p className="muted">Upload the clean hoodie photograph and the separate transparent drawstrings image. The editor places the club design between them.</p></div></div>
      <div className="hoodie-layer-upload-grid">
        <label className="studio-label">1. Hoodie base image<input type="file" accept="image/png,image/webp,image/jpeg" onChange={e => setHoodieBaseFile(e.target.files?.[0] ?? null)}/><small>{hoodieBaseFile ? hoodieBaseFile.name : "Choose the hoodie photograph without drawstrings."}</small></label>
        <label className="studio-label">2. Transparent drawstrings image<input type="file" accept="image/png,image/webp" onChange={e => setDrawstringsFile(e.target.files?.[0] ?? null)}/><small>{drawstringsFile ? drawstringsFile.name : "Choose the drawstrings-only transparent PNG or WebP."}</small></label>
      </div>
      <p className="studio-footnote">Both images must have identical pixel dimensions and alignment. Each file can be up to 15 MB. The existing catalogue original is kept as a fallback.</p>
      <button className="button button-primary" type="button" disabled={uploadingLayers || !hoodieBaseFile || !drawstringsFile} onClick={() => void uploadHoodieLayers()}>{uploadingLayers ? "Uploading layers…" : "Upload hoodie layers"}</button>
    </section>

    </>}

    {activeTab === "design" && <>
<section className="studio-section">
      <div className="studio-section-heading"><div><p className="eyebrow">STEP 02</p><h2>Choose a design template</h2><p className="muted">Choose from the original Echo Type and the three new clubwear designs.</p></div><span className="selection-count">{selectedDesigns.length} selected</span></div>
      <div className="design-template-grid">{designs.map((design, index) => <article className={selectedDesigns.includes(design.id) ? "design-template selected" : "design-template"} key={design.id}>
        <button className="design-select" type="button" onClick={() => toggleDesign(design.id)} aria-pressed={selectedDesigns.includes(design.id)}><span className="design-number">{String(index+1).padStart(2,"0")}</span><span className="design-check">{selectedDesigns.includes(design.id) ? "✓" : "+"}</span></button>
        <div className="design-preview"><DesignArtwork design={design} club={{ ...previewClub, badge_url: badgeUrl }}/></div>
        <div className="design-template-copy"><strong>{design.name}</strong><p>{design.detail}</p></div>
      </article>)}</div>
    </section>

    <section className="studio-section product-build-section">
      <div className="studio-section-heading"><div><p className="eyebrow">STEP 03</p><h2>Create products</h2><p className="muted">Apply your selected designs to the blank garments already in the catalogue.</p></div></div>
      <div className="garment-choice-grid">{garments.map(g => <label className={selectedGarments.includes(g.product_code) ? "garment-choice selected" : "garment-choice"} key={g.product_code}><input type="checkbox" checked={selectedGarments.includes(g.product_code)} onChange={() => toggleGarment(g.product_code)}/><span><strong>{g.product_name}</strong><small>{g.brand} · {g.product_code} · {g.category}</small></span></label>)}</div>
      {garments.length === 0 && <p className="muted">Add active blank garments in Product management before creating products.</p>}
      {error && <p className="form-message form-error">{error}</p>}{message && <p className="form-message form-success">{message}</p>}
      <button className="button button-primary create-club-products" type="button" disabled={saving || !selectedClubId || !selectedDesigns.length || !selectedGarments.length} onClick={() => void createProducts()}>{saving ? "Working…" : "Create selected products"}</button>
      <p className="studio-footnote">This creates saved product designs linked to the club and blank garment. It does not publish to Shopify or start checkout.</p>
    </section>

    <section className="studio-section generated-section"><div className="studio-section-heading"><div><p className="eyebrow">STEP 04 · TEMPLATE EDITOR</p><h2>Position designs on each garment</h2></div></div>
      {generated.filter(item => item.clubs?.id === selectedClubId).length ? <div className="generated-product-grid">{generated.filter(item => item.clubs?.id === selectedClubId).map(item => {
        const itemDesign = designs.find(design => design.id === item.design_id) ?? designs[0];
        const placement = placementFor(item);
        const itemClub = { club_name: item.clubs?.club_name ?? "Club", primary_colour: item.primary_colour, secondary_colour: item.secondary_colour, established_year: item.established_year ? String(item.established_year) : "", badge_url: item.clubs?.badge_url ?? null };
        // Resolve the hoodie asset directly from its product title as well as the
        // optional joined product code, so the base layer cannot disappear if that
        // relationship is absent in the API response.
        const isGd57Hoodie = item.catalogue_products?.product_code === "GD57" || /heavy blend hooded sweatshirt/i.test(item.product_title);
        const garmentImageUrl = item.image_url;
        return <article className="generated-product-card" key={item.id}>
          <div className="generated-garment-stage">
            {garmentImageUrl ? <img className="generated-garment-photo" src={garmentImageUrl} alt={item.product_title + " blank garment"} onError={event => { event.currentTarget.alt = "Garment photograph failed to load"; }} /> : <div className="generated-garment-placeholder">Product photograph unavailable</div>}
            <div className={"generated-garment-art" + (/\/(?:BLK|BLU|NVY|DKG)-front\.webp$/i.test(item.image_url ?? "") ? " dark-fabric" : "")} style={{ left: placement.x + "%", top: placement.y + "%", width: placement.scale + "%", transform: "translate(-50%, -50%)" }} onPointerDown={event => { event.preventDefault(); startDragging(item, event); }} onPointerMove={event => { if (resizeOffsets.current[item.id]) resizeDesign(item, event); else if (dragOffsets.current[item.id]) dragDesign(item, event); }} onPointerUp={() => { delete dragOffsets.current[item.id]; delete resizeOffsets.current[item.id]; }} onPointerCancel={() => { delete dragOffsets.current[item.id]; delete resizeOffsets.current[item.id]; }} title="Drag to position the design"><DesignArtwork design={itemDesign} club={itemClub} small garmentTone={/(?:ACW|WHT|WHI|WHITE|NAT|CRM)-front\.webp$/i.test(item.image_url ?? "") ? "light" : /(?:BLK|BLU|NVY|DKG)-front\.webp$/i.test(item.image_url ?? "") ? "dark" : "unknown"} /><span className="generated-garment-resize" role="presentation" onPointerDown={event => startResizing(item, event)} title="Drag corner to resize proportionally" /></div>
            {isGd57Hoodie && item.drawstrings_url && <img className="generated-garment-drawstrings" src={item.drawstrings_url} alt="" aria-hidden="true" />}
          </div>
          <div className="generated-product-copy"><strong>{item.product_title}</strong><p>{item.clubs?.club_name ?? "Club"} · {item.catalogue_products?.product_code ?? ""} · {item.design_name}</p><div className="generated-product-swatches"><span style={{background:item.primary_colour}}/><span style={{background:item.secondary_colour}}/></div><div className="print-placement-controls"><strong>Print placement</strong><p>Drag the artwork directly on the garment. Save once and every colour/product using this garment template will inherit the same position.</p><label>Design size <input type="range" min="15" max="80" value={placement.scale} onChange={e => setPlacementDrafts(all => ({ ...all, [item.id]: { ...placement, scale: Number(e.target.value) } }))}/><span>{placement.scale}%</span></label><button className="button button-secondary" type="button" disabled={saving} onClick={() => void savePlacement(item)}>Save template placement</button></div></div>
        </article>;
      })}</div> : <p className="muted">Save the selected club and create its T-shirt or hoodie product above. Each garment has one template editor; drag the artwork directly on the photograph and save it once.</p>}
    </section>
    </>}
    {error && <p className="form-message form-error">{error}</p>}{message && <p className="form-message form-success">{message}</p>}
    {loading && <p className="muted studio-loading">Loading your saved clubs and garments…</p>}
  </section>;
}
