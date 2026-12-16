"use client";

import { useEffect, useMemo, useState } from "react";

type Product = {
  id: string; product_code: string; brand: string; product_name: string; category: string;
  supplier: string; supplier_url: string | null; description: string | null; image_folder: string; active: boolean;
};
const blank = { product_code: "", brand: "", product_name: "", category: "T-shirts", supplier: "PenCarrie", supplier_url: "", description: "" };

export function ProductManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState(blank);
  const [editingCode, setEditingCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");

  async function loadProducts() {
    setLoading(true);
    try {
      const response = await fetch("/api/catalogue-products", { cache: "no-store" });
      const data = await response.json() as { products?: Product[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Could not load products.");
      setProducts(data.products ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load products."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void loadProducts(); }, []);

  const visible = useMemo(() => products.filter((p) => filter === "All" || (filter === "Inactive" ? !p.active : p.category === filter && p.active)), [products, filter]);
  function edit(product: Product) {
    setEditingCode(product.product_code);
    setForm({ product_code: product.product_code, brand: product.brand, product_name: product.product_name, category: product.category, supplier: product.supplier, supplier_url: product.supplier_url ?? "", description: product.description ?? "" });
    setMessage(""); setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function reset() { setForm(blank); setEditingCode(""); setMessage(""); setError(""); }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/catalogue-products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await response.json() as { product?: Product; error?: string };
      if (!response.ok) throw new Error(data.error || "Could not save product.");
      setMessage(data.product?.product_code + " saved. Its image folder is " + data.product?.image_folder + ".");
      reset(); await loadProducts();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save product."); }
    finally { setSaving(false); }
  }
  async function toggle(product: Product) {
    setError(""); setMessage("");
    try {
      const response = await fetch("/api/catalogue-products", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product_code: product.product_code, active: !product.active }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not update product.");
      await loadProducts();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update product."); }
  }

  return <section className="product-manager-page">
    <div className="catalogue-heading">
      <div><p className="eyebrow">WORKSPACE · CATALOGUE</p><h1>Product management</h1><p className="muted">Create and maintain the blank garments available to decorate for clubs.</p></div>
      <div className="catalogue-heading-actions"><a className="button button-secondary" href="/dashboard/catalogue">View catalogue</a><a className="button button-secondary" href="/dashboard/catalogue/upload">Upload image ZIP</a></div>
    </div>
    <div className="product-manager-grid">
      <form className="product-editor-card" onSubmit={save}>
        <div className="manager-card-heading"><div><p className="eyebrow">{editingCode ? "EDIT PRODUCT" : "NEW PRODUCT"}</p><h2>{editingCode ? "Update product details" : "Add a product"}</h2></div><span className="manager-step">01</span></div>
        <label>Supplier product code<input required maxLength={12} value={form.product_code} onChange={(e) => setForm({ ...form, product_code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} placeholder="e.g. GD57" disabled={!!editingCode} /></label>
        <div className="manager-form-row"><label>Brand<input required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="e.g. Gildan" /></label><label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option>T-shirts</option><option>Sweatshirts</option><option>Hoodies</option><option>Polos</option><option>Other</option></select></label></div>
        <label>Product name<input required value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} placeholder="e.g. Heavy Blend Hooded Sweatshirt" /></label>
        <label>Supplier<input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} placeholder="PenCarrie" /></label>
        <label>Supplier product link<input type="url" value={form.supplier_url} onChange={(e) => setForm({ ...form, supplier_url: e.target.value })} placeholder="https://..." /></label>
        <label>Product description<textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Product details, fabric, fit and decoration notes..." /></label>
        <div className="product-folder-preview"><strong>Image folder</strong><code>{form.product_code === "AT001" || form.product_code === "AT001B" ? "awdis-at001" : form.product_code ? form.product_code.toLowerCase() : "generated from product code"}</code><small>ZIP photographs with this supplier code in their filenames will be attached to this product.</small></div>
        {error && <p className="form-message form-error">{error}</p>}{message && <p className="form-message form-success">{message}</p>}
        <div className="manager-form-actions"><button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving…" : editingCode ? "Save changes" : "Create product"}</button>{editingCode && <button className="button button-secondary" type="button" onClick={reset}>Cancel</button>}</div>
      </form>
      <div className="product-list-card">
        <div className="manager-card-heading"><div><p className="eyebrow">YOUR RANGE</p><h2>Products <span className="manager-count">{products.length}</span></h2></div><span className="manager-step">02</span></div>
        <div className="manager-filters"><select aria-label="Filter products" value={filter} onChange={(e) => setFilter(e.target.value)}><option>All</option><option>T-shirts</option><option>Sweatshirts</option><option>Hoodies</option><option>Polos</option><option>Other</option><option>Inactive</option></select><button className="text-button" type="button" onClick={() => void loadProducts()}>Refresh</button></div>
        {loading ? <p className="muted manager-empty">Loading products…</p> : visible.length === 0 ? <p className="muted manager-empty">No products in this view yet. Add one using the form.</p> : <div className="managed-products">{visible.map((product) => <article className={product.active ? "managed-product" : "managed-product inactive"} key={product.product_code}>
          <div className="managed-product-mark">{product.product_code.slice(0, 2)}</div><div className="managed-product-info"><div className="managed-product-title"><strong>{product.product_name}</strong><span className={product.active ? "product-status active" : "product-status"}>{product.active ? "Active" : "Inactive"}</span></div><p>{product.brand} · {product.product_code} · {product.category}</p><small>Images: {product.image_folder}/</small><div className="managed-product-actions"><button type="button" className="text-button" onClick={() => edit(product)}>Edit details</button><a className="text-button" href="/dashboard/catalogue/upload">Upload images</a><button type="button" className="text-button" onClick={() => void toggle(product)}>{product.active ? "Deactivate" : "Activate"}</button></div></div>
        </article>)}</div>}
      </div>
    </div>
    <div className="manager-help"><strong>How image matching works</strong><p>Each image ZIP is read using its filename. For example, <code>GD57 BLK FRONT.jpg</code> is attached to product <strong>GD57</strong>, colour <strong>BLK</strong>, front view. The same product code must be used when creating the product and naming the supplier images.</p><a href="/dashboard/catalogue/upload">Go to image uploader →</a></div>
  </section>;
}
