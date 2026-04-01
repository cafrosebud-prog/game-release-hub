"use client";

import { useEffect, useState } from "react";

type GameDetail = {
  id: number;
  name: string;
  description_raw?: string;
  released?: string;
  rating?: number;
  genres?: Array<{ name: string }>;
  developers?: Array<{ name: string }>;
  publishers?: Array<{ name: string }>;
  platforms?: Array<{ platform: { name: string } }>;
  background_image?: string;
};

type Props = {
  gameId: string;
  gameName: string;
  gameDate: string;
  onClose: () => void;
  onStar: () => void;
  isStarred: boolean;
};

export default function GameDetailModal({ gameId, gameName, gameDate, onClose, onStar, isStarred }: Props) {
  const [detail, setDetail] = useState<GameDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      setError(false);
      try {
        const res = await fetch(`/api/game-detail?id=${gameId}`);
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        setDetail(data);
      } catch {
        setError(true);
      }
      setLoading(false);
    };
    fetchDetail();
  }, [gameId]);

  // Close on Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0,0,0,0.85)",
        zIndex: 3000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          backgroundColor: "#0f0f0f",
          border: "1px solid #232323",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "780px",
          maxHeight: "90vh",
          overflowY: "auto",
          position: "relative",
        }}
      >
        {/* Header image */}
        {detail?.background_image && (
          <div style={{
            width: "100%",
            height: 220,
            backgroundImage: `url(${detail.background_image})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            borderRadius: "16px 16px 0 0",
            position: "relative",
          }}>
            <div style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(to bottom, transparent 40%, #0f0f0f 100%)",
              borderRadius: "16px 16px 0 0",
            }} />
          </div>
        )}

        {/* Close button */}
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            background: "rgba(0,0,0,0.6)",
            border: "1px solid #374151",
            color: "#fff",
            borderRadius: "999px",
            width: 32,
            height: 32,
            cursor: "pointer",
            fontSize: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          ✕
        </button>

        <div style={{ padding: "24px 32px 32px" }}>
          {loading && (
            <div style={{ color: "#9ca3af", textAlign: "center", padding: 40 }}>
              Loading game details...
            </div>
          )}

          {error && (
            <div style={{ color: "#f87171", textAlign: "center", padding: 40 }}>
              Could not load game details. Try again later.
            </div>
          )}

          {!loading && !error && detail && (
            <>
              {/* Title + star */}
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 8 }}>
                <h2 style={{ color: "#fff", fontSize: 24, fontWeight: 900, margin: 0 }}>
                  {detail.name}
                </h2>
                <button
                  onClick={onStar}
                  style={{
                    background: isStarred ? "#0070f333" : "#1f2937",
                    border: `1.5px solid ${isStarred ? "#0070f3" : "#374151"}`,
                    color: "#fff",
                    borderRadius: "8px",
                    padding: "8px 14px",
                    cursor: "pointer",
                    fontSize: 13,
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                  }}
                >
                  {isStarred ? "⭐ Subscribed" : "⭐ Subscribe"}
                </button>
              </div>

              {/* Meta row */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 20 }}>
                {detail.released && (
                  <span style={tagStyle("#1f2937", "#9ca3af")}>
                    📅 {detail.released}
                  </span>
                )}
                {detail.rating != null && detail.rating > 0 && (
                  <span style={tagStyle("#1f2937", "#fbbf24")}>
                    ⭐ {detail.rating.toFixed(1)} / 5
                  </span>
                )}
                {detail.genres?.map(g => (
                  <span key={g.name} style={tagStyle("#4c1d95", "#ddd6fe")}>{g.name}</span>
                ))}
              </div>

              {/* Description */}
              {detail.description_raw && (
                <div style={{ marginBottom: 24 }}>
                  <h3 style={sectionTitle}>About</h3>
                  <p style={{ color: "#d1d5db", fontSize: 14, lineHeight: 1.7, margin: 0 }}>
                    {detail.description_raw.slice(0, 600)}{detail.description_raw.length > 600 ? "..." : ""}
                  </p>
                </div>
              )}

              {/* Details grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                {detail.developers && detail.developers.length > 0 && (
                  <div>
                    <h3 style={sectionTitle}>Developer</h3>
                    <p style={detailText}>{detail.developers.map(d => d.name).join(", ")}</p>
                  </div>
                )}
                {detail.platforms && detail.platforms.length > 0 && (
                  <div>
                    <h3 style={sectionTitle}>Platforms</h3>
                    <p style={detailText}>{detail.platforms.map(p => p.platform.name).join(", ")}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const tagStyle = (bg: string, color: string): React.CSSProperties => ({
  backgroundColor: bg,
  color,
  padding: "4px 10px",
  borderRadius: "999px",
  fontSize: 12,
  fontWeight: 600,
});

const sectionTitle: React.CSSProperties = {
  color: "#9ca3af",
  fontSize: 11,
  textTransform: "uppercase",
  letterSpacing: "0.5px",
  marginBottom: 6,
  marginTop: 0,
};

const detailText: React.CSSProperties = {
  color: "#e5e7eb",
  fontSize: 14,
  margin: 0,
};