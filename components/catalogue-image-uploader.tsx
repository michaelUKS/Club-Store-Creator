"use client";

import { useRef, useState } from "react";

type UploadResult = { name: string; ok: boolean; message: string };
type ImageIdentity = { code: string; view: "front" | "back" };

const allowedCodes = new Set([
  "ACW", "AIR", "BOT", "BPI", "BUR", "COR", "DBK", "DSN", "DUL", "ERG",
  "FIR", "HEA", "HPK", "KEL", "MOC", "NFN", "NTS", "OCR", "PUR", "ROY",
  "SAP", "SDC", "SEF", "SKY", "SNY",
]);
const supportedImage = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;

function identifyImage(filename: string): ImageIdentity | null {
  const match = /^(?:AT001[\s_-]+)?([A-Z]{3})[\s_-]+(FRONT|BACK)\.(?:jpe?g|png|webp|gif|bmp|avif)$/i.exec(filename);
  if (!match) return null;
  const code = match[1].toUpperCase();
  if (!allowedCodes.has(code)) return null;
  return { code, view: match[2].toLowerCase() as "front" | "back" };
}

async function convertToWebp(file: File): Promise<Blob> {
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
  } finally {
    bitmap.close();
  }
}

export function CatalogueImageUploader() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [results, setResults] = useState<UploadResult[]>([]);
  const [error, setError] = useState("");

  function onFilesSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    const valid = selected.filter((file) => supportedImage.test(file.name) && identifyImage(file.name));
    setFiles(valid);
    setCompleted(0);
    setResults([]);
    setError(selected.length === 0 ? "" : valid.length === 0
      ? "No recognised product images were found. Filenames should look like AT001 KEL FRONT.jpg or KEL-front.webp."
      : "");
    event.target.value = "";
  }

  async function uploadFolder() {
    if (files.length === 0 || busy) return;
    setBusy(true);
    setCompleted(0);
    setResults([]);
    setError("");
    const nextResults: UploadResult[] = [];

    for (const file of files) {
      const identity = identifyImage(file.name);
      if (!identity) continue;
      try {
        const webp = await convertToWebp(file);
        const uploadFile = new File([webp], `${identity.code}-${identity.view}.webp`, { type: "image/webp" });
        const body = new FormData();
        body.append("file", uploadFile, uploadFile.name);
        const response = await fetch("/api/catalogue-images/upload", { method: "POST", body });
        const payload = await response.json() as { ok?: boolean; error?: string; code?: string };
        nextResults.push({
          name: file.name,
          ok: response.ok && payload.ok === true,
          message: response.ok ? "Uploaded" : payload.error ?? "Upload failed",
        });
        // A missing server credential affects every file. Stop immediately instead
        // of sending the same doomed request for the remaining 49 images.
        if (response.status === 503 && payload.code === "SUPABASE_KEY_MISSING") {
          break;
        }
      } catch (err) {
        nextResults.push({
          name: file.name,
          ok: false,
          message: err instanceof Error ? err.message : "Could not process this image.",
        });
      }
      setResults([...nextResults]);
      setCompleted(nextResults.length);
    }

    setBusy(false);
  }

  const succeeded = results.filter((item) => item.ok).length;
  const failed = results.filter((item) => !item.ok).length;

  return (
    <section className="upload-page">
      <a className="header-link upload-back" href="/dashboard/catalogue">← Back to product catalogue</a>
      <p className="eyebrow">PRODUCT CATALOGUE · IMAGE MANAGEMENT</p>
      <h1>Upload product photographs</h1>
      <p className="muted upload-intro">Choose the extracted folder containing your product photographs. Common image formats are accepted and converted automatically for the catalogue.</p>

      <div className="upload-instructions">
        <h2>Before you start</h2>
        <ol>
          <li>Extract the PenCarrie image ZIP file.</li>
          <li>Choose the folder containing the images (JPG, JPEG, PNG, WebP and other common formats are supported).</li>
          <li>Filenames need the product colour code and view, for example <strong>AT001 KEL FRONT.jpg</strong> or <strong>KEL-back.png</strong>.</li>
          <li>Images are matched to their colour codes and front/back views automatically.</li>
        </ol>
      </div>

      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept="image/*"
        multiple
        onChange={onFilesSelected}
        onClick={(event) => {
          const input = event.currentTarget;
          input.setAttribute("webkitdirectory", "");
          input.setAttribute("directory", "");
        }}
      />

      <div className="upload-actions">
        <button className="button button-secondary" type="button" onClick={() => inputRef.current?.click()} disabled={busy}>Choose image folder</button>
        <span className="muted">{files.length ? `${files.length} recognised product images selected` : "No folder selected yet"}</span>
      </div>

      {files.length > 0 && (
        <div className="upload-selection">
          <div className="upload-selection-heading"><strong>Selected images</strong><span>{files.length} files</span></div>
          <div className="upload-file-list">{files.slice(0, 6).map((file) => <span key={file.webkitRelativePath || file.name}>{file.name}</span>)}{files.length > 6 && <span>and {files.length - 6} more…</span>}</div>
          <button className="button button-primary" type="button" onClick={uploadFolder} disabled={busy || files.length === 0}>
            {busy ? `Uploading… ${completed} / ${files.length}` : "Upload photographs"}
          </button>
        </div>
      )}

      {busy && <div className="upload-progress" role="status"><span style={{ width: `${files.length ? completed / files.length * 100 : 0}%` }} /></div>}
      {results.length > 0 && (
        <div className="upload-results" aria-live="polite">
          <h2>Upload results</h2>
          <p className="muted">{succeeded} uploaded · {failed} failed</p>
          {results.filter((item) => !item.ok).map((item) => <p className="form-message form-error" key={item.name}><strong>{item.name}:</strong> {item.message}</p>)}
          {!busy && failed === 0 && succeeded === 50 && <p className="form-message form-success">All 50 product photographs are uploaded. Open the catalogue to view them.</p>}
          {!busy && failed === 0 && succeeded !== 50 && <p className="form-message form-success">{succeeded} photographs uploaded successfully.</p>}
        </div>
      )}
      {error && <p className="form-message form-error">{error}</p>}
      <p className="upload-security-note">Uploads are restricted to your signed-in workspace and approved AT001 image filenames. Images are converted to WebP before being saved. No public upload permission is enabled on Storage.</p>
    </section>
  );
}
