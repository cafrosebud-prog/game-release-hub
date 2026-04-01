"use client";

import { useState, useEffect, useRef } from "react";
import { db, auth } from "../firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";

const ALERT_OPTIONS = [
  { key: "month", label: "1 month before", days: 30 },
  { key: "week", label: "1 week before", days: 7 },
  { key: "day", label: "1 day before", days: 1 },
  { key: "today", label: "Day of release", days: 0 },
];

type Subscription = {
  id: string;
  name: string;
  date: string;
  alerts: string[]; // keys from ALERT_OPTIONS
};

type Props = {
  games: Array<{ id: string; name: string; date: string }>;
  events: Array<{ id: string; name: string; date: string }>;
  starModalItem: { id: string; name: string; date: string } | null;
  setStarModalItem: (item: { id: string; name: string; date: string } | null) => void;
};
export default function NotificationSystem({ games, events, starModalItem, setStarModalItem }: Props) {
  const [subscriptions, setSubscriptions] = useState<Record<string, Subscription>>({});
  const [bellOpen, setBellOpen] = useState(false);
const starModal = starModalItem;
const setStarModal = setStarModalItem;
  const [pendingAlerts, setPendingAlerts] = useState<string[]>([]);
  const bellRef = useRef<HTMLDivElement>(null);

  // Load subscriptions from Firestore
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;
    getDoc(doc(db, "users", user.uid)).then(snap => {
      if (snap.exists()) {
        setSubscriptions(snap.data().subscriptions || {});
      }
    });
  }, []);

  // Close bell dropdown when clicking outside
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const saveSubscriptions = async (updated: Record<string, Subscription>) => {
    const user = auth.currentUser;
    if (!user) return;
    setSubscriptions(updated);
    await setDoc(doc(db, "users", user.uid), { subscriptions: updated }, { merge: true });
  };

  const openStarModal = (item: { id: string; name: string; date: string }) => {
    setStarModal(item);
    setPendingAlerts(subscriptions[item.id]?.alerts || []);
  };

  const toggleAlert = (key: string) => {
    setPendingAlerts(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const saveSubscription = async () => {
    if (!starModal) return;
    if (pendingAlerts.length === 0) {
      // Unsubscribe
      const updated = { ...subscriptions };
      delete updated[starModal.id];
      await saveSubscriptions(updated);
    } else {
      const updated = {
        ...subscriptions,
        [starModal.id]: {
          id: starModal.id,
          name: starModal.name,
          date: starModal.date,
          alerts: pendingAlerts,
        },
      };
      await saveSubscriptions(updated);
    }
    setStarModal(null);
  };

  // Calculate which subscriptions are upcoming
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingAlerts = Object.values(subscriptions).flatMap(sub => {
    const releaseDate = new Date(sub.date + "T00:00:00");
    return sub.alerts.flatMap(alertKey => {
      const option = ALERT_OPTIONS.find(o => o.key === alertKey);
      if (!option) return [];
      const alertDate = new Date(releaseDate);
      alertDate.setDate(alertDate.getDate() - option.days);
      alertDate.setHours(0, 0, 0, 0);
      const diffDays = Math.round((alertDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays < 0 || diffDays > 30) return [];
      return [{
        name: sub.name,
        date: sub.date,
        alertLabel: option.label,
        alertDate: alertDate.toISOString().split("T")[0],
        diffDays,
      }];
    });
  }).sort((a, b) => a.diffDays - b.diffDays);

  const badgeCount = upcomingAlerts.length;

  return (
    <>
      {/* Bell button */}
      <div ref={bellRef} style={{ position: "relative" }}>
        <button
          onClick={() => setBellOpen(v => !v)}
          style={{
            padding: "8px 12px",
            backgroundColor: "#1f2937",
            color: "#ffffff",
            border: "1px solid #374151",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "16px",
            position: "relative",
          }}
        >
          🔔
          {badgeCount > 0 && (
            <span style={{
              position: "absolute",
              top: -6,
              right: -6,
              backgroundColor: "#ef4444",
              color: "#fff",
              borderRadius: "999px",
              fontSize: "10px",
              fontWeight: "700",
              padding: "1px 5px",
              minWidth: 16,
              textAlign: "center",
            }}>
              {badgeCount}
            </span>
          )}
        </button>

        {/* Dropdown */}
        {bellOpen && (
          <div style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            backgroundColor: "#111",
            border: "1px solid #232323",
            borderRadius: "10px",
            padding: "12px",
            minWidth: "300px",
            zIndex: 1000,
            boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
          }}>
            <p style={{ color: "#9ca3af", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 10 }}>
              Upcoming Alerts
            </p>
            {upcomingAlerts.length === 0 ? (
              <p style={{ color: "#6b7280", fontSize: "13px" }}>
                No upcoming alerts. Star a game to get notified!
              </p>
            ) : (
              upcomingAlerts.map((alert, i) => (
                <div key={i} style={{
                  padding: "8px 10px",
                  borderRadius: "6px",
                  backgroundColor: "#1f2937",
                  marginBottom: 6,
                }}>
                  <p style={{ color: "#fff", fontSize: "13px", fontWeight: "700", marginBottom: 2 }}>
                    {alert.name}
                  </p>
                  <p style={{ color: "#9ca3af", fontSize: "11px" }}>
                    {alert.alertLabel} — {alert.diffDays === 0 ? "Today!" : `in ${alert.diffDays} day${alert.diffDays === 1 ? "" : "s"}`}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Star modal */}
      {starModal && (
        <div style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(0,0,0,0.7)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 2000,
        }}>
          <div style={{
            backgroundColor: "#111",
            border: "1px solid #232323",
            borderRadius: "12px",
            padding: "32px",
            width: "100%",
            maxWidth: "360px",
          }}>
            <h3 style={{ color: "#fff", marginBottom: 4, fontSize: "16px" }}>⭐ {starModal.name}</h3>
            <p style={{ color: "#9ca3af", fontSize: "12px", marginBottom: 20 }}>
              Releases on {starModal.date}. Choose when to be alerted:
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 24 }}>
              {ALERT_OPTIONS.map(option => (
                <button
                  key={option.key}
                  onClick={() => toggleAlert(option.key)}
                  style={{
                    padding: "10px 14px",
                    borderRadius: "6px",
                    border: `1.5px solid ${pendingAlerts.includes(option.key) ? "#0070f3" : "#374151"}`,
                    backgroundColor: pendingAlerts.includes(option.key) ? "#0070f333" : "#1f2937",
                    color: pendingAlerts.includes(option.key) ? "#fff" : "#9ca3af",
                    cursor: "pointer",
                    fontSize: "13px",
                    textAlign: "left",
                    fontWeight: pendingAlerts.includes(option.key) ? "700" : "400",
                  }}
                >
                  {pendingAlerts.includes(option.key) ? "✓ " : ""}{option.label}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => setStarModal(null)}
                style={{
                  flex: 1,
                  padding: "10px",
                  backgroundColor: "#1f2937",
                  color: "#fff",
                  border: "1px solid #374151",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                Cancel
              </button>
              <button
                onClick={saveSubscription}
                style={{
                  flex: 1,
                  padding: "10px",
                  backgroundColor: "#0070f3",
                  color: "#fff",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: "700",
                }}
              >
                {pendingAlerts.length === 0 ? "Remove" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Star buttons on games - exposed via window for page.tsx to use */}
      <div id="star-trigger-data" style={{ display: "none" }} />
    </>
  );
}

// Export the openStarModal trigger so page.tsx can call it
export { ALERT_OPTIONS };
export type { Subscription };