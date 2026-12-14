"use client";

import { useMemo, useState } from "react";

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

const storageBase = "https://rdkuvojbiqmqeqfyeato.supabase.co/storage/v1/object/public/product-catalogue/awdis-at001";

function ProductPhoto({ code, view }: { code: string; view: "front" | "back" }) {
  const [failed, setFailed] = useState(false);
  const src = `${storageBase}/${code}-${view}.webp`;

  if (failed) {
    return <div className="garment-photo-missing"><strong>Product photograph not uploaded yet</strong><span>Upload the AT001 image pack to the product-catalogue bucket to display the original PenCarrie photograph.</span></div>;
  }

  return <img className="garment-photo" src={src} alt={`AWDis AT001 ${code} ${view} view`} onError={() => setFailed(true)} />;
}

export function ProductCatalogue() {
  const [selectedCode, setSelectedCode] = useState("ACW");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("T-shirts");
  const [view, setView] = useState<"front" | "back">("front");
  const selected = colours.find((colour) => colour.code === selectedCode) ?? colours[0];
  const filtered = useMemo(() => colours.filter((colour) => (colour.name + " " + colour.code).toLowerCase().includes(query.toLowerCase())), [query]);

  return (
    <section className="catalogue-page">
      <div className="catalogue-heading">
        <div><p className="eyebrow">BLANK GARMENT RANGE</p><h1>Product catalogue</h1><p className="muted">Base garments ready for club designs and made-to-order production.</p></div>
        <div className="catalogue-heading-actions"><span className="catalogue-count">1 product · 25 colours</span><a className="button button-secondary" href="/dashboard/catalogue/upload">Upload product photos</a></div>
      </div>
      <nav className="catalogue-tabs" aria-label="Garment categories">
        {["T-shirts", "Sweatshirts", "Hoodies"].map((item) => <button key={item} className={category === item ? "catalogue-tab active" : "catalogue-tab"} onClick={() => setCategory(item)}>{item}{item !== "T-shirts" && <span>Coming next</span>}</button>)}
      </nav>
      {category === "T-shirts" ? (
        <div className="catalogue-layout">
          <article className="garment-card">
            <div className="garment-image-stage">
              <div className="garment-image-toolbar"><span className="image-label">PENCARRIE PRODUCT PHOTOGRAPH</span><div className="image-view-switch"><button type="button" className={view === "front" ? "active" : ""} onClick={() => setView("front")}>Front</button><button type="button" className={view === "back" ? "active" : ""} onClick={() => setView("back")}>Back</button></div></div>
              <ProductPhoto key={`${selected.code}-${view}`} code={selected.code} view={view} />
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
      ) : <div className="coming-soon-panel"><span>＋</span><h2>{category} range</h2><p>We’ll add the PenCarrie blank styles, colour options and product photography here next.</p></div>}
      <p className="catalogue-footnote">Original PenCarrie product photographs are displayed from the catalogue image library. Colour names and codes follow the PenCarrie range.</p>
    </section>
  );
}
