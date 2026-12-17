"use client";

import { useEffect, useMemo, useState } from "react";

const colours = [
  { code: "ACW", name: "Arctic White", hex: "#f4f3ef" },
  { code: "AIR", name: "Airforce Blue", hex: "#536c80" },
  { code: "BOT", name: "Bottle Green", hex: "#183e2d" },
  { code: "BPI", name: "Baby Pink", hex: "#e5a5b4" },
  { code: "BUR", name: "Burgundy", hex: "#74152f" },
  { code: "COR", name: "Cornflower Blue", hex: "#79b5e3" },
  { code: "DBK", name: "Deep Black", hex: "#17171b" },
  { code: "DSN", name: "Desert Sand", hex: "#c5a27f" },
  { code: "DUL", name: "Dusty Lilac", hex: "#89838e" },
  { code: "ERG", name: "Earthy Green", hex: "#535e43" },
  { code: "FIR", name: "Fire Red", hex: "#e21d32" },
  { code: "HEA", name: "Heather Grey", hex: "#b9b8ba" },
  { code: "HPK", name: "Hot Pink", hex: "#d50055" },
  { code: "KEL", name: "Kelly Green", hex: "#009b58" },
  { code: "MOC", name: "Mocha", hex: "#a18a77" },
  { code: "NFN", name: "New French Navy", hex: "#1d293b" },
  { code: "NTS", name: "Natural Stone", hex: "#d5c9b9" },
  { code: "OCR", name: "Orange Crush", hex: "#f47719" },
  { code: "PUR", name: "Purple", hex: "#673b91" },
  { code: "ROY", name: "Royal Blue", hex: "#174e9c" },
  { code: "SAP", name: "Sapphire Blue", hex: "#0786c4" },
  { code: "SDC", name: "Solid Charcoal", hex: "#48464d" },
  { code: "SEF", name: "Seafoam", hex: "#91b9b8" },
  { code: "SKY", name: "Sky Blue", hex: "#a8c6df" },
  { code: "SNY", name: "Sun Yellow", hex: "#f4d400" },
];

const hoodieColourCodes = [
  "ACY","ASA","ASH","AZA","BLK","CHA","CHY","CNB","DCH","DHE","FCHE","FDGN","FDPR","FOR","GAR","GHE","GOL","HEL","IGN","IND","LBL","LPI","MAR","MGR","MIN","NAV","OGO","ORA","ORC","PUR","RED","ROY","SAN","SAP","SGY","SYG","SYO","VIO","WHI"
];

const storageRoot = "https://rdkuvojbiqmqeqfyeato.supabase.co/storage/v1/object/public/product-catalogue";

function ProductPhoto({ folder, code, view, productName, srcOverride }: { folder: string; code: string; view: "front" | "back"; productName: string; srcOverride?: string }) {
  const [failed, setFailed] = useState(false);
  const src = srcOverride && view === "front" ? srcOverride : `${storageRoot}/${folder}/${code}-${view}.webp`;
  if (failed) return <div className="garment-photo-missing"><strong>Product photograph unavailable</strong><span>Check that the ${productName} image pack has been uploaded for colour ${code}.</span></div>;
  return <img className="garment-photo" src={src} alt={`${productName} ${code} ${view} view`} onError={() => setFailed(true)} />;
}

type SavedHoodieTemplate = { code: string; name: string; hex: string; image_url: string };

export function ProductCatalogue() {
  const [savedHoodieTemplates, setSavedHoodieTemplates] = useState<SavedHoodieTemplate[]>([]);
  useEffect(() => { void fetch("/api/club-studio/garment-colours", { cache: "no-store" }).then(response => response.ok ? response.json() : null).then(data => { if (Array.isArray(data?.templates)) setSavedHoodieTemplates(data.templates); }).catch(() => {}); }, []);
  const [selectedCode, setSelectedCode] = useState("ACW");
  const [selectedHoodieCode, setSelectedHoodieCode] = useState("BLK");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("T-shirts");
  const [view, setView] = useState<"front" | "back">("front");
  const selected = colours.find((colour) => colour.code === selectedCode) ?? colours[0];
  const filtered = useMemo(() => colours.filter((colour) => (colour.name + " " + colour.code).toLowerCase().includes(query.toLowerCase())), [query]);
  const allHoodieCodes = [...new Set([...hoodieColourCodes, ...savedHoodieTemplates.map(item => item.code)])];
  const filteredHoodies = useMemo(() => allHoodieCodes.filter((code) => (code + " " + (savedHoodieTemplates.find(item => item.code === code)?.name ?? "")).toLowerCase().includes(query.toLowerCase())), [query, savedHoodieTemplates]);
  const selectedSavedHoodie = savedHoodieTemplates.find(item => item.code === selectedHoodieCode);

  return (
    <section className="catalogue-page">
      <div className="catalogue-heading">
        <div><p className="eyebrow">BLANK GARMENT RANGE</p><h1>Product catalogue</h1><p className="muted">Base garments ready for club designs and made-to-order production.</p></div>
        <div className="catalogue-heading-actions"><span className="catalogue-count">2 products · {colours.length + hoodieColourCodes.length + savedHoodieTemplates.length} colours</span><a className="button button-secondary" href="/dashboard/catalogue/upload">Upload product photos</a></div>
      </div>
      <nav className="catalogue-tabs" aria-label="Garment categories">
        {["T-shirts", "Sweatshirts", "Hoodies"].map((item) => <button key={item} className={category === item ? "catalogue-tab active" : "catalogue-tab"} onClick={() => setCategory(item)}>{item}{item === "Sweatshirts" && <span>Coming next</span>}</button>)}
      </nav>
      {category === "T-shirts" ? (
        <div className="catalogue-layout">
          <article className="garment-card">
            <div className="garment-image-stage">
              <div className="garment-image-toolbar"><span className="image-label">PENCARRIE PRODUCT PHOTOGRAPH</span><div className="image-view-switch"><button type="button" className={view === "front" ? "active" : ""} onClick={() => setView("front")}>Front</button><button type="button" className={view === "back" ? "active" : ""} onClick={() => setView("back")} disabled={!!selectedSavedHoodie}>Back</button></div></div>
              <ProductPhoto key={`at001-${selected.code}-${view}`} folder="awdis-at001" code={selected.code} view={view} productName="AWDis AT001 T-shirt" />
            </div>
            <div className="garment-card-body"><div className="garment-kicker">AWDis · AT001</div><h2>Unisex 150 T-Shirt</h2><p className="muted">Lightweight, relaxed-fit T-shirt with a PurePrint surface designed for decoration.</p><div className="garment-facts"><span><strong>150gsm</strong><small>Fabric weight</small></span><span><strong>100% cotton*</strong><small>Composition</small></span><span><strong>S–5XL</strong><small>Adult size range</small></span></div><p className="garment-note">*Heather Grey is 90% cotton / 10% viscose. 4XL–5XL availability varies by colour.</p><a className="supplier-link" href="https://www.pencarrie.com/catalogue/products/AT001-awdis-unisex-150-t-shirt" target="_blank" rel="noreferrer">View supplier product ↗</a></div>
          </article>
          <aside className="colour-panel">
            <div className="colour-panel-heading"><div><h2>Available colours</h2><p>{colours.length} PenCarrie colour options</p></div><span className="colour-code">{selected.code}</span></div>
            <label className="colour-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search colours..." /></label>
            <div className="colour-grid">
              {filtered.map((colour) => <button key={colour.code} className={selectedCode === colour.code ? "colour-option selected" : "colour-option"} onClick={() => { setSelectedCode(colour.code); setView("front"); }} aria-pressed={selectedCode === colour.code}><span className="colour-swatch" style={{ backgroundColor: colour.hex }} /><span className="colour-name">{colour.name}</span><span className="colour-code-small">{colour.code}</span></button>)}
            </div>
            {filtered.length === 0 && <p className="muted no-colours">No colours match that search.</p>}
            <div className="selected-colour"><span className="selected-swatch" style={{ backgroundColor: selected.hex }} /><div><small>SELECTED COLOUR</small><strong>{selected.name}</strong></div></div>
          </aside>
        </div>
      ) : category === "Hoodies" ? (
        <div className="catalogue-layout">
          <article className="garment-card">
            <div className="garment-image-stage">
              <div className="garment-image-toolbar"><span className="image-label">PENCARRIE PRODUCT PHOTOGRAPH</span><div className="image-view-switch"><button type="button" className={view === "front" ? "active" : ""} onClick={() => setView("front")}>Front</button><button type="button" className={view === "back" ? "active" : ""} onClick={() => setView("back")} disabled={!!selectedSavedHoodie}>Back</button></div></div>
              <ProductPhoto key={`gd57-${selectedHoodieCode}-${view}`} folder="gd57" code={selectedHoodieCode} view={view} productName="Gildan GD57 hoodie" srcOverride={selectedSavedHoodie?.image_url} />
            </div>
            <div className="garment-card-body"><div className="garment-kicker">Gildan · GD57 (18500)</div><h2>Heavy Blend™ Hooded Sweatshirt</h2><p className="muted">Classic-fit hooded sweatshirt with a double-lined hood, drawcord and front pouch pocket.</p><div className="garment-facts"><span><strong>270–280gsm</strong><small>Fabric weight</small></span><span><strong>50/50</strong><small>Cotton / polyester</small></span><span><strong>S–5XL</strong><small>Adult size range</small></span></div><a className="supplier-link" href="https://www.pencarrie.com/catalogue/products/GD57-gildan-heavy-blend-hooded-sweatshirt" target="_blank" rel="noreferrer">View supplier product ↗</a></div>
          </article>
          <aside className="colour-panel">
            <div className="colour-panel-heading"><div><h2>Available colours</h2><p>{hoodieColourCodes.length} supplier colours · {savedHoodieTemplates.length} custom templates</p></div><span className="colour-code">{selectedHoodieCode}</span></div>
            <label className="colour-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search colour codes..." /></label>
            <div className="colour-grid">
              {filteredHoodies.map((code) => <button key={code} className={selectedHoodieCode === code ? "colour-option selected" : "colour-option"} onClick={() => { setSelectedHoodieCode(code); setView("front"); }} aria-pressed={selectedHoodieCode === code}><span className="colour-swatch" style={{ backgroundColor: savedHoodieTemplates.find(item => item.code === code)?.hex ?? "#e6e6e6" }} /><span className="colour-name">{savedHoodieTemplates.find(item => item.code === code)?.name ?? code}</span><span className="colour-code-small">{savedHoodieTemplates.some(item => item.code === code) ? "CUSTOM" : "GD57"}</span></button>)}
            </div>
            {filteredHoodies.length === 0 && <p className="muted no-colours">No colour codes match that search.</p>}
            <div className="selected-colour"><span className="selected-swatch" style={{ backgroundColor: selectedSavedHoodie?.hex ?? "#e6e6e6" }} /><div><small>SELECTED COLOUR</small><strong>{selectedSavedHoodie?.name ?? selectedHoodieCode}</strong></div></div>
          </aside>
        </div>
      ) : <div className="coming-soon-panel"><span>＋</span><h2>Sweatshirts</h2><p>We’ll add the PenCarrie blank styles, colour options and product photography here next.</p></div>}
      <p className="catalogue-footnote">Original PenCarrie product photographs are displayed from the catalogue image library. Product codes and colour codes identify the uploaded supplier images.</p>
    </section>
  );
}
