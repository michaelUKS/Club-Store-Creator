"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { DesignArtwork, designs } from "@/components/club-studio";

type StoreProduct = {
  id: string; design_id: string; design_name: string; product_title: string; primary_colour: string; secondary_colour: string;
  catalogue_products?: { product_code: string; product_name: string; brand: string; category: string; description?: string | null } | null;
  image_url?: string | null; drawstrings_url?: string | null; colour_options?: { code: string; url: string }[];
  established_year?: number | null; print_x?: number | null; print_y?: number | null; print_scale?: number | null;
};
type StoreData = { club: { id: string; club_name: string; primary_colour: string; secondary_colour: string; established_year?: number | null; badge_url?: string | null }; products: StoreProduct[] };

function ProductMockup({ product, club, imageUrl, colourCode }: { product: StoreProduct; club: StoreData["club"]; imageUrl: string; colourCode?: string }) {
  const design = designs.find(item => item.id === product.design_id) ?? designs[0];
  // Match the garment-tone detection used by the Design Studio exactly. In particular,
  // the layered BLK-front-base.png hoodie is intentionally "unknown" there; treating
  // it as dark here changes the artwork ink colours compared with the saved template.
  const tone = /(?:ACW|WHT|WHI|WHITE|NAT|CRM)-front\\.webp$/i.test(imageUrl.split("?")[0])
    ? "light"
    : /(?:BLK|BLU|NVY|DKG)-front\\.webp$/i.test(imageUrl.split("?")[0])
      ? "dark"
      : "unknown";
  const placement = { x: product.print_x ?? (product.design_id === "left-chest-badge" ? 39 : 50), y: product.print_y ?? 31, scale: product.print_scale ?? (product.design_id === "left-chest-badge" ? 20 : product.design_id === "shirt-stripes-badge" ? 78 : 42) };
  return <div className="generated-garment-stage mock-store-garment-stage">
    <img className="generated-garment-photo" src={imageUrl} alt={product.product_title + " garment"} />
    <div className={"generated-garment-art" + (tone === "dark" ? " dark-fabric" : "")} style={{ left: placement.x + "%", top: placement.y + "%", width: placement.scale + "%", transform: "translate(-50%, -50%)" }}><DesignArtwork design={design} club={{ club_name: club.club_name, primary_colour: product.primary_colour || club.primary_colour, secondary_colour: product.secondary_colour || club.secondary_colour, established_year: String(product.established_year ?? club.established_year ?? ""), badge_url: club.badge_url }} small garmentTone={tone} /></div>
    {product.drawstrings_url && colourCode === "BLK" && <img className="generated-garment-drawstrings mock-store-drawstrings" src={product.drawstrings_url} alt="" aria-hidden="true" />}
  </div>;
}

const categoryNames = ["All products", "T-shirts", "Hoodies", "Sweatshirts", "Accessories"];

export function MockClubStore({ clubId }: { clubId: string }) {
  const [data, setData] = useState<StoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("All products");
  const [selected, setSelected] = useState<StoreProduct | null>(null);
  const [selectedColour, setSelectedColour] = useState<{ code: string; url: string } | null>(null);
  const [size, setSize] = useState("M");
  const [activeSection, setActiveSection] = useState("Home");

  useEffect(() => {
    let alive = true;
    fetch("/api/mock-store/" + encodeURIComponent(clubId), { cache: "no-store" })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Could not load this store.");
        if (alive) setData(payload);
      })
      .catch(reason => { if (alive) setError(reason instanceof Error ? reason.message : "Could not load this store."); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [clubId]);

  const products = data?.products ?? [];
  const visible = useMemo(() => category === "All products" ? products : products.filter(item => item.catalogue_products?.category === category), [products, category]);
  const featured = products.slice(0, 3);
  const club = data?.club;
  const brandStyle = club ? ({ "--store-primary": club.primary_colour, "--store-secondary": club.secondary_colour } as CSSProperties & { "--store-primary": string; "--store-secondary": string }) : undefined;

  function openProduct(product: StoreProduct) {
    setSelected(product);
    setSelectedColour(product.colour_options?.find(option => option.url === product.image_url) ?? product.colour_options?.[0] ?? null);
    setSize("M");
    setActiveSection("Shop");
  }

  if (loading) return <main className="mock-store-loading"><span className="mock-store-loader" />Preparing club store…</main>;
  if (error || !club) return <main className="mock-store-error"><p className="store-kicker">CLUB STORE</p><h1>Store unavailable</h1><p>{error || "This club could not be found."}</p><a href="/dashboard/mock-stores">Back to mock stores</a></main>;

  return <main className="mock-store" style={brandStyle}>
    <div className="mock-store-announcement">OFFICIAL CLUB STORE <span>·</span> MADE FOR THE FANS</div>
    <header className="mock-store-header">
      <a className="mock-store-brand" href="#home" onClick={() => { setSelected(null); setActiveSection("Home"); }}>
        <span className="mock-store-crest">{club.badge_url ? <img src={club.badge_url} alt={club.club_name + " badge"} /> : <span>{club.club_name.slice(0,2).toUpperCase()}</span>}</span>
        <span className="mock-store-brand-name">{club.club_name}<small>OFFICIAL CLUB SHOP</small></span>
      </a>
      <nav className="mock-store-nav" aria-label="Store navigation">
        {["Home", "Shop", "T-shirts", "Hoodies", "Sweatshirts", "Our club"].map(item => <button key={item} className={activeSection === item ? "active" : ""} onClick={() => { setSelected(null); setActiveSection(item); if (item === "T-shirts" || item === "Hoodies" || item === "Sweatshirts") setCategory(item); else if (item === "Shop") setCategory("All products"); }}>{item}</button>)}
      </nav>
      <a className="mock-store-preview-link" href="/dashboard/mock-stores">Preview mode</a>
    </header>

    {selected ? <section className="mock-product-detail">
      <button className="mock-back-link" onClick={() => setSelected(null)}>← Back to {selected.catalogue_products?.category ?? "shop"}</button>
      <div className="mock-product-detail-grid">
        <div className="mock-product-detail-image">
          {selectedColour?.url && club ? <ProductMockup product={selected} club={club} imageUrl={selectedColour.url} colourCode={selectedColour.code} /> : <div className="mock-no-image">Product photography coming soon</div>}
          <span className="mock-image-note">PRODUCT IMAGE · FRONT VIEW</span>
        </div>
        <div className="mock-product-detail-copy">
          <p className="store-kicker">{selected.catalogue_products?.category ?? "CLUB COLLECTION"}</p>
          <h1>{selected.product_title}</h1>
          <p className="mock-detail-brand">{selected.catalogue_products?.brand ?? "Club collection"} · Made to order</p>
          <p className="mock-detail-description">{selected.catalogue_products?.description || "A club-designed supporter essential, created using the club's colours and identity. Each item is made to order."}</p>
          <div className="mock-detail-rule" />
          <label className="mock-detail-label">COLOUR <strong>{selectedColour?.code ?? "Default"}</strong></label>
          <div className="mock-colour-options">{(selected.colour_options ?? []).map(option => <button key={option.code} title={option.code} className={selectedColour?.code === option.code ? "selected" : ""} onClick={() => setSelectedColour(option)}><img src={option.url} alt={option.code} /></button>)}</div>
          <label className="mock-detail-label" htmlFor="mock-size">SIZE</label>
          <select id="mock-size" value={size} onChange={event => setSize(event.target.value)}><option>XS</option><option>S</option><option>M</option><option>L</option><option>XL</option><option>2XL</option><option>3XL</option></select>
          <button className="mock-not-live-button" disabled>Mock store preview · Ordering disabled</button>
          <p className="mock-detail-footnote">This is a visual prototype. Product ordering and checkout are not connected.</p>
        </div>
      </div>
    </section> : <>
      {activeSection === "Our club" ? <section className="mock-about-section">
        <div className="mock-about-crest">{club.badge_url ? <img src={club.badge_url} alt="" /> : club.club_name.slice(0,2)}</div>
        <p className="store-kicker">MORE THAN A CLUB</p><h1>{club.club_name}</h1>
        <p>Wear your colours with pride. This is the official mock store for {club.club_name}, bringing supporters a collection inspired by the club and its community.</p>
        {club.established_year && <span className="mock-founded">EST. {club.established_year}</span>}
        <button className="mock-primary-button" onClick={() => { setActiveSection("Shop"); setCategory("All products"); }}>Explore the collection</button>
      </section> : <>
        <section className="mock-store-hero" id="home">
          <div className="mock-hero-copy"><p className="store-kicker">THE OFFICIAL {club.club_name.toUpperCase()} STORE</p><h1>Wear your<br/><em>colours.</em></h1><p>Made for the matchday. Designed for the community. Discover the latest club collection.</p><button className="mock-primary-button" onClick={() => { setActiveSection("Shop"); setCategory("All products"); document.getElementById("mock-shop")?.scrollIntoView({ behavior: "smooth" }); }}>SHOP THE COLLECTION <span>→</span></button><div className="mock-hero-caption">CLUB PRIDE. EVERY DAY.</div></div>
          <div className="mock-hero-art"><div className="mock-hero-orbit" /><div className="mock-hero-crest">{club.badge_url ? <img src={club.badge_url} alt="" /> : club.club_name.slice(0,2).toUpperCase()}</div><div className="mock-hero-wordmark">{club.club_name.toUpperCase()}</div><div className="mock-hero-season">SUPPORTER COLLECTION <span>·</span> EST. {club.established_year ?? "20XX"}</div></div>
          <div className="mock-hero-side">OFFICIAL CLUB MERCHANDISE <span>01 / COLLECTION</span></div>
        </section>
        <section className="mock-store-benefits"><div><span>01</span><strong>Made for supporters</strong><small>Club identity in every detail</small></div><div><span>02</span><strong>Made to order</strong><small>Created when you order</small></div><div><span>03</span><strong>Wear your colours</strong><small>Show your club pride</small></div></section>
        <section className="mock-store-section" id="mock-shop">
          <div className="mock-section-heading"><div><p className="store-kicker">THE CLUB COLLECTION</p><h2>Shop the range<span>.</span></h2></div><p>Support your club on and off the pitch.</p></div>
          <div className="mock-category-pills">{categoryNames.map(item => <button key={item} className={category === item ? "active" : ""} onClick={() => { setCategory(item); setActiveSection("Shop"); }}>{item}</button>)}</div>
          {visible.length ? <div className="mock-product-grid">{visible.map((product,index) => <article className="mock-product-card" key={product.id}>
            <button className="mock-product-image" onClick={() => openProduct(product)}>{product.image_url && club ? <ProductMockup product={product} club={club} imageUrl={product.image_url} colourCode={product.colour_options?.find(option => option.url === product.image_url)?.code} /> : <span className="mock-no-image">Product image coming soon</span>}<span className="mock-product-tag">{index === 0 ? "CLUB COLLECTION" : product.design_name.toUpperCase()}</span><span className="mock-product-quick">VIEW PRODUCT ↗</span></button>
            <div className="mock-product-info"><div><p>{product.catalogue_products?.category ?? "CLUB COLLECTION"}</p><h3>{product.product_title}</h3></div><button onClick={() => openProduct(product)} aria-label={"View " + product.product_title}>↗</button></div>
          </article>)}</div> : <div className="mock-empty-collection"><strong>The collection is taking shape.</strong><p>There are no {category.toLowerCase()} in this club's collection yet.</p><button onClick={() => setCategory("All products")}>View all products</button></div>}
        </section>
        <section className="mock-club-banner"><div className="mock-banner-badge">{club.badge_url ? <img src={club.badge_url} alt="" /> : club.club_name.slice(0,2)}</div><div><p className="store-kicker">ONE CLUB. ONE COMMUNITY.</p><h2>Our club. Our colours. <em>Our pride.</em></h2></div><button onClick={() => setActiveSection("Our club")}>DISCOVER THE CLUB ↗</button></section>
      </>}
    </>}
    <footer className="mock-store-footer"><div className="mock-footer-brand">{club.badge_url && <img src={club.badge_url} alt="" />}<strong>{club.club_name}</strong></div><span>OFFICIAL CLUB STORE · MOCK PREVIEW</span><a href="/dashboard/mock-stores">BACK TO STORE MANAGER ↑</a><small>© {new Date().getFullYear()} {club.club_name}. Prototype storefront.</small></footer>
  </main>;
}
