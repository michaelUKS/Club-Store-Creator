"use client";

import { useRef, useState } from "react";

type UploadResult = { name: string; ok: boolean; message: string };

export function CatalogueImageUploader() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [results, setResults] = useState<UploadResult[]>([]);
  const [error, setError] = useState("");

  function chooseFolder() {
    inputRef.current?.click();
  }

  function onFilesSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    const valid = selected.filter((file) => file.name.toLowerCase().endsWith(".webp"));
    setFiles(valid);
    setCompleted(0);
    setResults([]);
    setError(selected.length === 0 ? "" : valid.length === 0 ? "No WebP images were found in that folder." : "");
  }

  async function uploadFolder() {
    if (files.length === 0 || busy) return;
    setBusy(true);
    setCompleted(0);
    setResults([]);
    setError("");
    const nextResults: UploadResult[] = [];

    for (const file of files) {
      const relativePath = (file as File & { webkitRelativePath?: string }).webkitRelativePath ?? "";
      const inExpectedFolder = relativePath.split("/").length >= 2 && relativePath.split("/").slice(-2, -1)[0] === "awdis-at001";
      if (!inExpectedFolder) {
        nextResults.push({ name: file.name, ok: false, message: "File must be inside the awdis-at001 folder." });
        setResults([...nextResults]);
        setCompleted(nextResults.length);
        continue;
      }

      const body = new FormData();
      body.append("file", file, file.name);
      try {
        const response = await fetch("/api/catalogue-images/upload", { method: "POST", body });
        const payload = await response.json() as { ok?: boolean; error?: string };
        nextResults.push({
          name: file.name,
          ok: response.ok && payload.ok === true,
          message: response.ok ? "Uploaded" : payload.error ?? "Upload failed",
        });
      } catch {
        nextResults.push({ name: file.name, ok: false, message: "Connection failed. Try this file again." });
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
      <p className="muted upload-intro">Choose the extracted <strong>awdis-at001</strong> folder. We’ll upload the 50 original front and back product photographs to the catalogue and match them to their colour codes automatically.</p>

      <div className="upload-instructions">
        <h2>Before you start</h2>
        <ol>
          <li>Download and extract the prepared AT001 image pack.</li>
          <li>Choose the <strong>awdis-at001</strong> folder itself, not the ZIP file.</li>
          <li>Check that 50 WebP images are listed, then start the upload.</li>
        </ol>
      </div>

      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept=".webp,image/webp"
        multiple
        onChange={onFilesSelected}
        onClick={(event) => {
          const input = event.currentTarget;
          input.setAttribute("webkitdirectory", "");
          input.setAttribute("directory", "");
        }}
      />

      <div className="upload-actions">
        <button className="button button-secondary" type="button" onClick={chooseFolder} disabled={busy}>Choose image folder</button>
        <span className="muted">{files.length ? `${files.length} WebP images selected` : "No folder selected yet"}</span>
      </div>

      {files.length > 0 && (
        <div className="upload-selection">
          <div className="upload-selection-heading"><strong>Selected images</strong><span>{files.length} files</span></div>
          <div className="upload-file-list">{files.slice(0, 6).map((file) => <span key={file.name}>{file.name}</span>)}{files.length > 6 && <span>and {files.length - 6} more…</span>}</div>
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
      <p className="upload-security-note">Uploads are restricted to your signed-in workspace and the approved AT001 image filenames. No public upload permission is enabled on Storage.</p>
    </section>
  );
}
