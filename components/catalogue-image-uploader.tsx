"use client";
import { useEffect, useRef, useState } from "react";

type UploadResult = { name: string; productCode: string; ok: boolean; message: string };
type ProductChoice = { product_code: string; product_name: string; brand: string; active: boolean };
type ImageIdentity = { productCode: string; colourCode: string; view: "front" | "back" };
const supportedImage = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;
const MAX_ZIP_SIZE = 100 * 1024 * 1024;

function identifyImage(filename: string): ImageIdentity | null {
  const base = filename.split(/[\\/]/).pop() ?? filename;
  const match = /^([A-Z0-9]{3,12})[\s_-]+([A-Z0-9]{2,6})[\s_-]+(FRONT|BACK)\.(?:jpe?g|png|webp|gif|bmp|avif)$/i.exec(base);
  if (!match) return null;
  return { productCode: match[1].toUpperCase(), colourCode: match[2].toUpperCase(), view: match[3].toLowerCase() as "front" | "back" };
}

async function convertToWebp(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare this image.");
    context.drawImage(bitmap, 0, 0);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("This image format could not be converted by your browser.")), "image/webp", 0.9);
    });
  } finally { bitmap.close(); }
}

async function extractZip(zipFile: File): Promise<Array<{ name: string; blob: Blob }>> {
  if (zipFile.size > MAX_ZIP_SIZE) throw new Error("The ZIP is larger than the 100 MB limit.");
  const buffer = await zipFile.arrayBuffer();
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const minEocd = Math.max(0, bytes.length - 65557);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= minEocd; i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("This does not appear to be a valid ZIP file.");
  const entryCount = view.getUint16(eocd + 10, true);
  let cursor = view.getUint32(eocd + 16, true);
  const extracted: Array<{ name: string; blob: Blob }> = [];
  for (let entry = 0; entry < entryCount; entry++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) throw new Error("The ZIP contains an unsupported directory format.");
    const flags = view.getUint16(cursor + 8, true);
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = new TextDecoder().decode(bytes.slice(cursor + 46, cursor + 46 + nameLength));
    cursor += 46 + nameLength + extraLength + commentLength;
    if (name.endsWith("/") || !supportedImage.test(name) || (flags & 1) !== 0) continue;
    if (compressedSize === 0xffffffff || localOffset === 0xffffffff) throw new Error("ZIP64 archives are not supported yet.");
    if (!identifyImage(name) || view.getUint32(localOffset, true) !== 0x04034b50) continue;
    const dataStart = localOffset + 30 + view.getUint16(localOffset + 26, true) + view.getUint16(localOffset + 28, true);
    const compressed = bytes.slice(dataStart, dataStart + compressedSize);
    let blob: Blob;
    if (method === 0) blob = new Blob([compressed]);
    else if (method === 8) blob = await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw" as CompressionFormat))).blob();
    else continue;
    extracted.push({ name, blob });
  }
  return extracted;
}

export function CatalogueImageUploader() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [products, setProducts] = useState<ProductChoice[]>([]);
  const [selectedProductCode, setSelectedProductCode] = useState("");
  useEffect(() => { fetch("/api/catalogue-products", { cache: "no-store" }).then((r) => r.json()).then((data: { products?: ProductChoice[] }) => { const active = (data.products ?? []).filter((p) => p.active); setProducts(active); if (active.length) setSelectedProductCode((current) => current || active[0].product_code); }).catch(() => undefined); }, []);
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [total, setTotal] = useState(0);
  const [results, setResults] = useState<UploadResult[]>([]);
  const [error, setError] = useState("");

  function onFileSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setZipFile(selected && /\.zip$/i.test(selected.name) ? selected : null);
    setResults([]); setCompleted(0); setTotal(0);
    setError(selected && !/\.zip$/i.test(selected.name) ? "Please choose a PenCarrie ZIP file." : "");
    event.target.value = "";
  }

  async function uploadZip() {
    if (!zipFile || busy || !selectedProductCode) return;
    setBusy(true); setCompleted(0); setTotal(0); setResults([]); setError("");
    const nextResults: UploadResult[] = [];
    try {
      const entries = await extractZip(zipFile);
      const unique = new Map<string, { name: string; blob: Blob; identity: ImageIdentity }>();
      for (const entry of entries) {
        const identity = identifyImage(entry.name);
        if (!identity) continue;
        const key = identity.productCode + "/" + identity.colourCode + "-" + identity.view;
        if (!unique.has(key)) unique.set(key, { ...entry, identity });
      }
      const images = Array.from(unique.values()).map((entry) => ({ ...entry, identity: { ...entry.identity, productCode: selectedProductCode } }));
      setTotal(images.length);
      if (images.length === 0) { setError("No recognised product photographs were found. Expected filenames such as AT001 KEL FRONT.jpg."); return; }

      for (const entry of images) {
        try {
          const webp = await convertToWebp(entry.blob);
          const filename = entry.identity.colourCode + "-" + entry.identity.view + ".webp";
          const body = new FormData();
          body.append("file", new File([webp], filename, { type: "image/webp" }));
          body.append("productCode", entry.identity.productCode);
          body.append("colourCode", entry.identity.colourCode);
          const response = await fetch("/api/catalogue-images/upload", { method: "POST", body });
          const payload = await response.json() as { ok?: boolean; error?: string; code?: string };
          nextResults.push({ name: entry.name, productCode: entry.identity.productCode, ok: response.ok && payload.ok === true, message: response.ok ? "Uploaded and attached to " + entry.identity.productCode : payload.error ?? "Upload failed" });
          setResults([...nextResults]); setCompleted(nextResults.length);
          if (response.status === 503 && payload.code === "SUPABASE_KEY_MISSING") break;
        } catch (err) {
          nextResults.push({ name: entry.name, productCode: entry.identity.productCode, ok: false, message: err instanceof Error ? err.message : "Could not process this image." });
          setResults([...nextResults]); setCompleted(nextResults.length);
        }
      }
    } catch (err) { setError(err instanceof Error ? err.message : "The ZIP could not be processed."); }
    finally { setBusy(false); }
  }

  // Summarise the completed ZIP import without embedding escaped line breaks in the source.
  const succeeded = results.filter((item) => item.ok).length;
  const failed = results.filter((item) => !item.ok).length;
  const attachedProducts = Array.from(new Set(results.filter((item) => item.ok).map((item) => item.productCode)));
  return (
    <section className="upload-page">
      <a className="header-link upload-back" href="/dashboard/catalogue">← Back to product catalogue</a>
      <p className="eyebrow">PRODUCT CATALOGUE · IMAGE MANAGEMENT</p>
      <h1>Import product photographs</h1>
      <p className="muted upload-intro">Each image is attached to its product using the supplier product code in its filename. For example, files beginning <strong>GD57</strong> are saved against the GD57 hoodie, not the T-shirt.</p>
      <p className="muted upload-intro">Upload a PenCarrie ZIP directly. The app extracts photographs, recognises product codes, colours and front/back views, converts images to WebP and saves them to the catalogue.</p>
      <div className="upload-instructions">
        <h2>How it works</h2>
        <ol>
          <li>Download the product image ZIP from PenCarrie.</li>
          <li>Select the ZIP below — there is no need to extract it first.</li>
          <li>Choose the product above. The importer reads the colour and front/back view from each filename, then attaches every image in this ZIP to that selected product.</li>
          <li>Images upload individually, so failed images can be retried without restarting the whole batch.</li>
        </ol>
      </div>
      <input ref={inputRef} className="visually-hidden" type="file" accept=".zip,application/zip" onChange={onFileSelected} />
      <label className="upload-product-select">Attach images to product
        <select value={selectedProductCode} onChange={(event) => setSelectedProductCode(event.target.value)} disabled={busy || products.length === 0}>
          {products.map((product) => <option key={product.product_code} value={product.product_code}>{product.product_name} · {product.product_code}</option>)}
        </select>
        {products.length === 0 && <small>Add an active product in Product management before uploading its images.</small>}
      </label>
      <div className="upload-actions">
        <button className="button button-secondary" type="button" onClick={() => inputRef.current?.click()} disabled={busy || !selectedProductCode}>Choose PenCarrie ZIP</button>
        <span className="muted">{zipFile ? zipFile.name : "No ZIP selected"}</span>
      </div>
      {zipFile && <div className="upload-selection">
        <div className="upload-selection-heading"><strong>Selected archive</strong><span>{(zipFile.size / 1024 / 1024).toFixed(1)} MB</span></div>
        <button className="button button-primary" type="button" onClick={uploadZip} disabled={busy || !selectedProductCode}>{busy ? "Importing… " + completed + (total ? " / " + total : "") : "Import photographs"}</button>
      </div>}
      {busy && <div className="upload-progress" role="status"><span style={{ width: (total ? completed / total * 100 : 0) + "%" }} /></div>}
      {results.length > 0 && <div className="upload-results" aria-live="polite">
        <h2>Import results</h2><p className="muted">{succeeded} uploaded · {failed} failed</p>
        {attachedProducts.length > 0 && <p className="form-message form-success">Images attached to product code{attachedProducts.length === 1 ? "" : "s"}: <strong>{attachedProducts.join(", ")}</strong>. The catalogue uses this product code to display the photographs.</p>}
        {results.filter((item) => !item.ok).map((item) => <p className="form-message form-error" key={item.name}><strong>{item.name}:</strong> {item.message}</p>)}
        {!busy && failed === 0 && <p className="form-message form-success">{succeeded} product photographs uploaded successfully.</p>}
      </div>}
      {error && <p className="form-message form-error">{error}</p>}
      <p className="upload-security-note">Only signed-in workspace users can upload. The Supabase secret remains server-side; no public Storage upload permission is enabled.</p>
    </section>
  );
}
