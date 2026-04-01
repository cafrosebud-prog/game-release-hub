"use client";

import { useEffect } from "react";

type EventItem = {
  id: string;
  name: string;
  date: string;
  type: "livestream" | "esports";
  source?: string;
  url?: string;
  game?: string;
  beginAt?: string;
  tournament?: string;
  opponents?: string[];
};

type Props = {
  event: EventItem;
  onClose: () => void;
  onStar: () => void;
  isStarred: boolean;
};

export default function EsportsDetailModal({ event, onClose, onStar, isStarred }: Props) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const formatTime = (isoString?: string) => {
    if (!isoString) return null;
    const date = new Date(isoString);
    return date.toLocaleString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const isLivestream = event.type === "livestream";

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
          maxWidth: "560px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Header banner */}
        <div style={{
          background: isLivestream
            ? "linear-gradient(135deg, #1a1a2e, #16213e)"
            : "linear-gradient(135deg, #1a0a00, #2d1200)",
          padding: "32px 32px 24px",
          borderBottom: "1px solid #232323",
        }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>
            {isLivestream ? "📡" : "🏆"}
          </div>
          <h2 style={{ color: "#fff", fontSize: 22, fontWeight: 900, margin: "0 0 8px 0", paddingRight: 40 }}>
            {event.name}
          </h2>
          {event.game && (
            <span style={{
              backgroundColor: "#f59e0b22",
              color: "#fde68a",
              border: "1px solid #f59e0b",
              padding: "3px 10px",
              borderRadius: "999px",
              fontSize: 12,
              fontWeight: 700,
            }}>
              {event.game}
            </span>
          )}
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            background: "rgba(0,0,0,0.4)",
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
          {/* Details */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 24 }}>
            {event.beginAt && (
              <div>
                <p style={labelStyle}>Start Time</p>
                <p style={valueStyle}>🕐 {formatTime(event.beginAt)}</p>
              </div>
            )}
            {event.tournament && (
              <div>
                <p style={labelStyle}>Tournament</p>
                <p style={valueStyle}>🏅 {event.tournament}</p>
              </div>
            )}
            {event.opponents && event.opponents.length > 0 && (
              <div>
                <p style={labelStyle}>Teams</p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {event.opponents.map((team, i) => (
                    <span key={i} style={{
                      backgroundColor: "#1f2937",
                      color: "#e5e7eb",
                      border: "1px solid #374151",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      fontSize: 13,
                      fontWeight: 700,
                    }}>
                      {team}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={onStar}
              style={{
                flex: 1,
                padding: "10px",
                backgroundColor: isStarred ? "#0070f333" : "#1f2937",
                color: "#fff",
                border: `1.5px solid ${isStarred ? "#0070f3" : "#374151"}`,
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {isStarred ? "⭐ Subscribed" : "⭐ Subscribe"}
            </button>
            {event.url && (
              <a
                href={event.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  flex: 1,
                  padding: "10px",
                  backgroundColor: "#7c3aed",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 700,
                  textDecoration: "none",
                  textAlign: "center",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                📺 Watch Stream
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  color: "#9ca3af",
  fontSize: 11,
  textTransform: "uppercase",
  letterSpacing: "0.5px",
  margin: "0 0 4px 0",
};

const valueStyle: React.CSSProperties = {
  color: "#e5e7eb",
  fontSize: 14,
  margin: 0,
};