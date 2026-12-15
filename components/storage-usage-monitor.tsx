"use client";

import { useEffect, useState } from "react";

type StorageUsage = {
  totalBytes: number;
  totalFiles: number;
  warningBytes: number;
  limitBytes: number;
  measuredAt: string;
  buckets: { bucket: string; files: number; bytes: number }[];
};

function formatMegabytes(bytes: number) {
  return (bytes / (1024 * 1024)).toLocaleString("en-GB", { maximumFractionDigits: 1 }) + " MB";
}

export function StorageUsageMonitor() {
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadUsage() {
      try {
        const response = await fetch("/api/storage-usage", { cache: "no-store" });
        const payload = await response.json() as StorageUsage & { error?: string };
        if (!response.ok) throw new Error(payload.error || "Storage usage could not be loaded.");
        if (active) {
          setUsage(payload);
          setError("");
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Storage usage could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadUsage();
    const interval = window.setInterval(() => void loadUsage(), 15 * 60 * 1000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const percent = usage ? Math.min(100, usage.totalBytes / usage.warningBytes * 100) : 0;
  const warning = usage ? usage.totalBytes >= usage.warningBytes : false;
  const remaining = usage ? Math.max(0, usage.warningBytes - usage.totalBytes) : 0;

  return (
    <section
      aria-live="polite"
      style={{
        border: `1px solid ${warning ? "#d97706" : "#d9e1e8"}`,
        borderRadius: 14,
        background: warning ? "#fff8eb" : "#ffffff",
        padding: "18px 20px",
        marginTop: 24,
        color: "#17212b",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <p style={{ margin: 0, fontSize: 11, fontWeight: 700, letterSpacing: "0.09em", color: "#667481" }}>SUPABASE STORAGE</p>
          <h2 style={{ margin: "5px 0 0", fontSize: 19, fontWeight: 700 }}>Storage usage</h2>
        </div>
        <span style={{ fontSize: 12, fontWeight: 700, color: warning ? "#9a4d00" : "#52616e" }}>
          {loading ? "Checking…" : warning ? "Approaching storage limit" : "Below warning level"}
        </span>
      </div>

      {error ? (
        <p style={{ margin: "14px 0 0", color: "#a12622", fontSize: 13 }}>{error}</p>
      ) : loading && !usage ? (
        <p style={{ margin: "14px 0 0", color: "#667481", fontSize: 13 }}>Checking the current size of stored files…</p>
      ) : usage ? (
        <>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
            <strong style={{ fontSize: 27, lineHeight: 1.1 }}>{formatMegabytes(usage.totalBytes)}</strong>
            <span style={{ fontSize: 13, color: "#667481" }}>of 900 MB warning threshold</span>
          </div>
          <div style={{ height: 9, background: "#e8edf1", borderRadius: 999, overflow: "hidden", marginTop: 12 }}>
            <div style={{ height: "100%", width: `${percent}%`, background: warning ? "#d97706" : "#32845d", borderRadius: 999, transition: "width 180ms ease" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 8, fontSize: 12, color: "#667481", flexWrap: "wrap" }}>
            <span>{usage.totalFiles.toLocaleString("en-GB")} stored files</span>
            <span>{warning ? "Warning threshold reached" : `${formatMegabytes(remaining)} until warning`}</span>
          </div>
          {warning && (
            <p style={{ margin: "12px 0 0", fontSize: 13, lineHeight: 1.5, color: "#8a4700" }}>
              Storage has reached 900 MB. Review and remove files that are no longer needed before adding more.
            </p>
          )}
          {usage.buckets.length > 0 && (
            <div style={{ marginTop: 14, borderTop: "1px solid #e8edf1", paddingTop: 10 }}>
              <p style={{ margin: "0 0 7px", fontSize: 11, fontWeight: 700, color: "#667481", letterSpacing: "0.06em" }}>BY BUCKET</p>
              {usage.buckets.map((bucket) => (
                <div key={bucket.bucket} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "4px 0", fontSize: 12, color: "#52616e" }}>
                  <span>{bucket.bucket} · {bucket.files.toLocaleString("en-GB")} files</span>
                  <strong style={{ color: "#17212b" }}>{formatMegabytes(bucket.bytes)}</strong>
                </div>
              ))}
            </div>
          )}
          <p style={{ margin: "12px 0 0", fontSize: 11, lineHeight: 1.5, color: "#77838d" }}>
            Current stored-file total across all buckets · refreshed every 15 minutes. This is not Supabase’s time-weighted monthly GB-hour billing average.
          </p>
        </>
      ) : null}
    </section>
  );
}
