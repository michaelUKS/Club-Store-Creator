"use client";

import { useEffect, useState } from "react";

type Club = { id: string; club_name: string; primary_colour: string; secondary_colour: string };
export function MockStoreLauncher() {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/club-studio", { cache: "no-store" }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load clubs.");
      setClubs(data.clubs ?? []);
    }).catch(reason => setError(reason instanceof Error ? reason.message : "Could not load clubs.")).finally(() => setLoading(false));
  }, []);
  return <section className="mock-launcher-page">
    <div className="catalogue-heading"><div><p className="eyebrow">STOREFRONT BUILDER</p><h1>Mock club stores</h1><p className="muted">Preview the reusable online shop template for each club. Each store automatically uses its saved club badge and colours.</p></div><a className="button button-secondary" href="/dashboard/club-studio">Club details & badges</a></div>
    {loading ? <p className="muted">Loading your clubs…</p> : error ? <p className="form-message form-error">{error}</p> : clubs.length ? <div className="mock-launcher-grid">{clubs.map(club => <article className="mock-launcher-card" key={club.id}><div className="mock-launcher-art" style={{ background: "linear-gradient(135deg,"+club.primary_colour+","+club.secondary_colour+")" }}><span>{club.club_name.slice(0,2).toUpperCase()}</span><small>OFFICIAL CLUB STORE</small></div><div className="mock-launcher-copy"><h2>{club.club_name}</h2><p>Branded shop · product collections · product detail preview</p><a className="button button-primary" href={"/store/"+club.id}>Open mock store <span>→</span></a></div></article>)}</div> : <div className="mock-launcher-empty"><h2>No clubs added yet</h2><p>Add a club and upload its badge in Club Design Studio to create its mock store.</p><a className="button button-primary" href="/dashboard/club-studio">Add a club</a></div>}
  </section>;
}
