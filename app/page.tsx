"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { collection, onSnapshot, setDoc, doc, writeBatch, getDoc } from "firebase/firestore";
import { db, auth } from "./firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { useRouter } from "next/navigation";
import NotificationSystem from "./components/NotificationSystem";
import GameDetailModal from "./components/GameDetailModal";
import EsportsDetailModal from "./components/EsportsDetailModal";

const SYNC_INTERVAL_MS = 24 * 60 * 60 * 1000;

const formatLocalDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const CONSOLE_KEYS = ["switch", "playstation", "xbox", "pc"] as const;
type ConsoleKey = (typeof CONSOLE_KEYS)[number];
type PlatformClass =
  | "switch"
  | "playstation"
  | "xbox"
  | "pc"
  | "multi"
  | "other"
  | "livestream"
  | "esports";

type Game = {
  id: string;
  name: string;
  date: string;
  image?: string;
  platforms?: string[];
};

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

const mapRawgPlatformToConsole = (platformName: string): ConsoleKey | null => {
  const lower = platformName.toLowerCase();
  if (lower.includes("nintendo") || lower.includes("switch")) return "switch";
  if (lower.includes("playstation") || lower === "ps5" || lower === "ps4") return "playstation";
  if (lower.includes("xbox")) return "xbox";
  if (lower === "pc" || lower.includes("windows")) return "pc";
  return null;
};

const getGamePlatformClass = (game: Game): PlatformClass => {
  const getGamePlatformClass = (game: Game): PlatformClass => {
  const names = game.platforms ?? [];
  const matched = new Set<ConsoleKey>();
  for (const name of names) {
    const mapped = mapRawgPlatformToConsole(name);
    if (mapped) matched.add(mapped);
  }
  console.log(game.name, names, matched.size, Array.from(matched));
  if (matched.size > 1) return "multi";
  if (matched.has("switch")) return "switch";
  if (matched.has("playstation")) return "playstation";
  if (matched.has("xbox")) return "xbox";
  if (matched.has("pc")) return "pc";
  return "other";
};
  const names = game.platforms ?? [];
  const matched = new Set<ConsoleKey>();
  for (const name of names) {
    const mapped = mapRawgPlatformToConsole(name);
    if (mapped) matched.add(mapped);
  }
  if (matched.size > 1) return "multi";
  if (matched.has("switch")) return "switch";
  if (matched.has("playstation")) return "playstation";
  if (matched.has("xbox")) return "xbox";
  if (matched.has("pc")) return "pc";
  return "other";
};

export default function Home() {
  const [games, setGames] = useState<Game[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [lastTimestamp, setLastTimestamp] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [starModalItem, setStarModalItem] = useState<{ id: string; name: string; date: string } | null>(null);
  const [selectedGame, setSelectedGame] = useState<{ id: string; name: string; date: string } | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [userPrefs, setUserPrefs] = useState<{
    favoriteGames: string[];
    gamingPlatforms: string[];
    streamingPlatform: string;
  } | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [calendarView, setCalendarView] = useState<"hub" | "mine">("hub");
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
const [showLivestreams, setShowLivestreams] = useState(true);
const [showEsports, setShowEsports] = useState(true);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Close menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
      if (!user) {
        router.push("/login");
      } else {
        getDoc(doc(db, "users", user.uid)).then(snap => {
          if (snap.exists()) {
            const data = snap.data();
            setUserPrefs({
              favoriteGames: data.favoriteGames || [],
              gamingPlatforms: data.gamingPlatforms || [],
              streamingPlatform: data.streamingPlatform || "",
            });
            setSelectedPlatforms(data.gamingPlatforms || []);
          }
        });
      }
    });
    return () => unsub();
  }, []);

 useEffect(() => {
  if (userPrefs) {
    if (window.location.search.includes("view=mine")) {
      setCalendarView("mine");
    } else if (userPrefs.gamingPlatforms.length > 0 || userPrefs.favoriteGames.length > 0) {
      setCalendarView("mine");
    }
  }
}, [userPrefs]);

  const syncGames = useCallback(async (force = false) => {
    if (!force && lastTimestamp && Date.now() - lastTimestamp < SYNC_INTERVAL_MS) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [gamesRes, eventsRes] = await Promise.all([
        fetch("/api/rawg"),
        fetch("/api/events"),
      ]);
      const data = await gamesRes.json();
      const eventData = await eventsRes.json();

      if (!data.results) {
        console.error("No results from API:", data);
        setLoading(false);
        return;
      }

      const seen = new Set<string>();
      let batch = writeBatch(db);
      let count = 0;

      for (const game of data.results) {
        const id = game.id.toString();
        if (seen.has(id)) continue;
        seen.add(id);
        const platforms = (game.platforms ?? [])
          .map((p: any) => p?.platform?.name)
          .filter(Boolean);
        batch.set(doc(db, "games", id), {
          name: game.name,
          date: game.released || "2099-12-31",
          image: game.background_image,
          platforms,
        });
        count++;
        if (count % 500 === 0) {
          await batch.commit();
          batch = writeBatch(db);
        }
      }
      await batch.commit();

      const eventBatch = writeBatch(db);
      const seenEvents = new Set<string>();
      const eventResults = eventData?.results ?? [];
      for (const event of eventResults) {
        const id = String(event.id);
        if (seenEvents.has(id)) continue;
        seenEvents.add(id);
       eventBatch.set(doc(db, "events", id), {
  name: event.name,
  date: event.date,
  type: event.type,
  source: event.source || "unknown",
  url: event.url || "",
  game: event.game || "",
  beginAt: event.beginAt || "",
  tournament: event.tournament || "",
  opponents: event.opponents || [],
});
      }
      await eventBatch.commit();
      await setDoc(doc(db, "metadata", "last_fetch"), { timestamp: Date.now() });
    } catch (err) {
      console.error("Fetch failed:", err);
    }
    setLoading(false);
  }, [lastTimestamp]);

  useEffect(() => {
    const unsubGames = onSnapshot(collection(db, "games"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Game[];
      const unique = Array.from(new Map(list.map((g) => [g.id, g])).values());
      setGames(unique);
    });
    const unsubEvents = onSnapshot(collection(db, "events"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as EventItem[];
      const unique = Array.from(new Map(list.map((e) => [e.id, e])).values());
      setEvents(unique);
    });
    const unsubMeta = onSnapshot(doc(db, "metadata", "last_fetch"), (d) => {
      if (d.exists()) {
        const ts = d.data().timestamp;
        setLastTimestamp(ts);
        setLastUpdated(new Date(ts).toLocaleString());
      } else {
        setLoading(false);
      }
    });
    return () => {
      unsubGames();
      unsubEvents();
      unsubMeta();
    };
  }, []);

  useEffect(() => {
    syncGames();
    const interval = setInterval(() => syncGames(true), SYNC_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [syncGames]);

  const filteredGames = games.filter(g => Number(g.date?.slice(0, 4)) >= 2026);
  const grouped = filteredGames.reduce((acc: Record<string, Game[]>, game) => {
    const d = game.date;
    if (!acc[d]) acc[d] = [];
    acc[d].push(game);
    return acc;
  }, {});

  const sortedDates = Object.keys(grouped).sort();
  const filteredEvents = events.filter(e => Number(e.date?.slice(0, 4)) >= 2026);
  const groupedEvents = filteredEvents.reduce((acc: Record<string, EventItem[]>, event) => {
    const d = event.date;
    if (!acc[d]) acc[d] = [];
    acc[d].push(event);
    return acc;
  }, {});

  const getDaysInMonth = (year: number, month: number) => {
    const date = new Date(year, month, 1);
    const days = [];
    while (date.getMonth() === month) {
      days.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    return days;
  };

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
  const gamesThisMonth = sortedDates
    .filter((date) => date.startsWith(monthPrefix))
    .flatMap((date) => grouped[date]);
  const eventsThisMonth = Object.keys(groupedEvents)
    .filter((date) => date.startsWith(monthPrefix))
    .flatMap((date) => groupedEvents[date]);

  const myCalendarGames = userPrefs ? gamesThisMonth.filter(game => {
    const platformClass = getGamePlatformClass(game);
   const matchesPlatform = selectedPlatforms.length === 0 || selectedPlatforms.includes(platformClass);
    const matchesFavorite = userPrefs.favoriteGames.length > 0 &&
      userPrefs.favoriteGames.some(f => game.name.toLowerCase().includes(f.toLowerCase()));
    return matchesPlatform || matchesFavorite;
  }) : gamesThisMonth;

  const baseGames = calendarView === "mine" ? myCalendarGames : gamesThisMonth;

  const filteredBySearch = activeSearch.trim()
    ? baseGames.filter(game => game.name.toLowerCase().includes(activeSearch.trim().toLowerCase()))
    : baseGames;

 const visibleEvents = eventsThisMonth.filter(event => {
  if (calendarView === "hub") return true;
  if (event.type === "livestream" && !showLivestreams) return false;
  if (event.type === "esports" && !showEsports) return false;
  if (!userPrefs) return true;
  if (event.type === "livestream") {
    return userPrefs.streamingPlatform === "both" ||
      (userPrefs.streamingPlatform === "twitch" && event.source?.toLowerCase().includes("twitch")) ||
      (userPrefs.streamingPlatform === "youtube" && event.source?.toLowerCase().includes("youtube"));
  }
  return true;
});

  const days = getDaysInMonth(year, month);
  const firstDayOffset = new Date(year, month, 1).getDay();
  const totalCells = firstDayOffset + days.length;
  const trailingEmptyCount = (7 - (totalCells % 7)) % 7;
  const calendarCells: Array<Date | null> = [
    ...Array(firstDayOffset).fill(null),
    ...days,
    ...Array(trailingEmptyCount).fill(null),
  ];

  const handleSearch = () => {
    setActiveSearch(search);
    const match = games.find(g => g.name.toLowerCase().includes(search.trim().toLowerCase()));
    if (match?.date) {
      const d = new Date(match.date);
      setVisibleMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    }
  };

  if (authLoading) return <div style={{ color: "#fff", padding: 40 }}>Loading...</div>;
  if (!currentUser) return null;

  return (
    <main className="calendar-main">
      {/* Hamburger sliding menu */}
      <div ref={menuRef}>
        {/* Overlay */}
        {menuOpen && (
          <div
            onClick={() => setMenuOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(0,0,0,0.5)",
              zIndex: 900,
            }}
          />
        )}

        {/* Slide-in panel */}
        <div style={{
          position: "fixed",
          top: 0,
          left: menuOpen ? 0 : "-280px",
          width: 280,
          height: "100vh",
          backgroundColor: "#111",
          borderRight: "1px solid #232323",
          zIndex: 1000,
          transition: "left 0.3s ease",
          padding: "32px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}>
          <p style={{ color: "#9ca3af", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 8 }}>
            Calendar View
          </p>
          <button
            onClick={() => { setCalendarView("hub"); setMenuOpen(false); }}
            style={{
              padding: "12px 16px",
              borderRadius: "8px",
              border: `1.5px solid ${calendarView === "hub" ? "#0070f3" : "#374151"}`,
              backgroundColor: calendarView === "hub" ? "#0070f333" : "#1f2937",
              color: calendarView === "hub" ? "#fff" : "#9ca3af",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 14,
              textAlign: "left",
            }}
          >
            🌐 Hub Calendar
          </button>
          <button
            onClick={() => { setCalendarView("mine"); setMenuOpen(false); }}
            style={{
              padding: "12px 16px",
              borderRadius: "8px",
              border: `1.5px solid ${calendarView === "mine" ? "#0070f3" : "#374151"}`,
              backgroundColor: calendarView === "mine" ? "#0070f333" : "#1f2937",
              color: calendarView === "mine" ? "#fff" : "#9ca3af",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 14,
              textAlign: "left",
            }}
          >
            ⭐ My Calendar
          </button>
{calendarView === "mine" && userPrefs && userPrefs.gamingPlatforms.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <p style={{ color: "#9ca3af", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 8 }}>
                Filter Platforms
              </p>
              {["switch", "playstation", "xbox", "pc"].map(p => (
                <label key={p} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={selectedPlatforms.includes(p)}
                    onChange={() => setSelectedPlatforms(prev =>
                      prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]
                    )}
                    style={{ width: 16, height: 16, accentColor: "#0070f3" }}
                  />
                  <span style={{ color: "#e5e7eb", fontSize: 14, textTransform: "capitalize" }}>{p}</span>
                </label>
              ))}
              <label style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={showLivestreams}
                  onChange={() => setShowLivestreams(v => !v)}
                  style={{ width: 16, height: 16, accentColor: "#0070f3" }}
                />
                <span style={{ color: "#e5e7eb", fontSize: 14 }}>Livestreams</span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={showEsports}
                  onChange={() => setShowEsports(v => !v)}
                  style={{ width: 16, height: 16, accentColor: "#0070f3" }}
                />
                <span style={{ color: "#e5e7eb", fontSize: 14 }}>Esports</span>
              </label>
            </div>
          )}
          <div style={{ flex: 1 }} />
          <div style={{ flex: 1 }} />

          <button
            onClick={() => { auth.signOut(); router.push("/login"); }}
            style={{
              padding: "12px 16px",
              borderRadius: "8px",
              border: "1px solid #374151",
              backgroundColor: "#1f2937",
              color: "#e5e7eb",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 14,
              textAlign: "left",
            }}
          >
            🚪 Sign Out
          </button>
        </div>
      </div>

      <header className="calendar-header">
        <div className="calendar-header-row">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* Hamburger button */}
            <button
              onClick={() => setMenuOpen(v => !v)}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "4px 6px",
                display: "flex",
                flexDirection: "column",
                gap: 5,
              }}
            >
              <span style={{ display: "block", width: 22, height: 2, backgroundColor: "#fff", borderRadius: 2 }} />
              <span style={{ display: "block", width: 22, height: 2, backgroundColor: "#fff", borderRadius: 2 }} />
              <span style={{ display: "block", width: 22, height: 2, backgroundColor: "#fff", borderRadius: 2 }} />
            </button>
            <div>
              <h1 style={{ color: "#ffffff" }}>📅 The Players Hub</h1>
              <p style={{ color: "#aaaaaa" }}>Last Sync: {lastUpdated || "Never"}</p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button
              onClick={() => syncGames(true)}
              disabled={loading}
              style={{
                padding: "8px 16px",
                cursor: loading ? "not-allowed" : "pointer",
                backgroundColor: "#0070f3",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
              }}
            >
              {loading ? "Syncing..." : "Sync Data"}
            </button>
            <NotificationSystem
              games={games}
              events={events}
              starModalItem={starModalItem}
              setStarModalItem={setStarModalItem}
            />
          </div>
        </div>
      </header>

      {/* Current view indicator */}
      <div style={{ textAlign: "center", marginBottom: 8 }}>
        <span style={{
          fontSize: 12,
          color: "#9ca3af",
          backgroundColor: "#1f2937",
          padding: "4px 12px",
          borderRadius: "999px",
          border: "1px solid #374151",
        }}>
          {calendarView === "hub" ? "🌐 Hub Calendar" : "⭐ My Calendar"}
        </span>
      </div>

      <div className="month-nav">
        <div className="calendar-controls">
          <button
            onClick={() => setVisibleMonth(new Date(year, month - 1, 1))}
            className="month-nav-btn"
          >
            ◀
          </button>
          <strong className="calendar-month-title" style={{ color: "#93c5fd" }}>
            {new Date(year, month, 1).toLocaleString(undefined, { month: "long", year: "numeric" })}
          </strong>
          <button
            onClick={() => setVisibleMonth(new Date(year, month + 1, 1))}
            className="month-nav-btn"
          >
            ▶
          </button>
        </div>
        <button
          onClick={() => {
            const now = new Date();
            setVisibleMonth(new Date(now.getFullYear(), now.getMonth(), 1));
          }}
          className="month-nav-today"
        >
          Jump to current month
        </button>
      </div>

      <div style={{ marginBottom: 16, display: "flex", flexDirection: "row", alignItems: "center", gap: 16, justifyContent: "center" }}>
        <input
          type="text"
          placeholder="Search games by name..."
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            if (e.target.value === "") setActiveSearch("");
          }}
          onKeyDown={e => { if (e.key === "Enter") handleSearch(); }}
          style={{ padding: 8, borderRadius: 6, border: "1px solid #333", minWidth: 220, backgroundColor: "#1f2937", color: "#fff" }}
        />
        <button
          onClick={handleSearch}
          style={{
            padding: "8px 14px",
            backgroundColor: "#0070f3",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "700",
          }}
        >
          Search
        </button>
      </div>

      <div key={calendarView} className="calendar-content" style={{
        opacity: 1,
        transition: "opacity 0.3s ease",
        animation: "fadeIn 0.3s ease",
      }}>
        <section className="calendar-board">
          <div className="calendar-grid">
            {WEEKDAY_LABELS.map((label) => (
              <div key={label} className="calendar-weekday-label" style={{ pointerEvents: "none" }}>
                {label}
              </div>
            ))}
            {calendarCells.map((day, idx) =>
              day ? (
                <div key={formatLocalDate(day)} className="calendar-day-cell">
                  <strong className="calendar-day-number">{day.getDate()}</strong>
                  <div className="calendar-day-games">
                    {(filteredBySearch.filter(g => g.date === formatLocalDate(day)) || [])
                      .map((game) => (
                        <div
                          key={game.id}
                          className={`calendar-game-item game-platform-${getGamePlatformClass(game)}`}
                          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}
                        >
                          <span
                            onClick={e => { e.stopPropagation(); setSelectedGame({ id: game.id, name: game.name, date: game.date }); }}
                            style={{ cursor: "pointer", flex: 1 }}
                          >
                            🎮 {game.name}
                          </span>
                         
                        </div>
                      ))}
                    {(visibleEvents.filter(e => e.date === formatLocalDate(day)))
                      .map((event) => (
                        <div
                          key={event.id}
                          className={`calendar-game-item game-platform-${event.type}`}
                          title={event.source ? `${event.source}${event.url ? ` - ${event.url}` : ""}` : undefined}
                          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}
                        >
                         <span
  onClick={e => { e.stopPropagation(); setSelectedEvent(event); }}
  style={{ cursor: "pointer", flex: 1 }}
>
  {event.type === "livestream" ? "📺" : "🏆"} {event.name}
</span>
                          
                        </div>
                      ))}
                  </div>
                </div>
              ) : (
                <div key={`empty-${idx}`} className="calendar-empty-cell" />
              )
            )}
          </div>
        </section>
      </div>

      {loading && games.length === 0 && (
        <p style={{ color: "#aaaaaa", marginTop: "20px" }}>Loading games...</p>
      )}
      {!loading && sortedDates.length === 0 && events.length === 0 && (
        <p style={{ color: "#aaaaaa", marginTop: "20px" }}>No calendar items found.</p>
      )}

      {selectedGame && (
        <GameDetailModal
          gameId={selectedGame.id}
          gameName={selectedGame.name}
          gameDate={selectedGame.date}
          onClose={() => setSelectedGame(null)}
          onStar={() => { setStarModalItem(selectedGame); setSelectedGame(null); }}
          isStarred={!!starModalItem && starModalItem.id === selectedGame.id}
        />
      )}
      {selectedEvent && (
  <EsportsDetailModal
    event={selectedEvent}
    onClose={() => setSelectedEvent(null)}
    onStar={() => { setStarModalItem({ id: selectedEvent.id, name: selectedEvent.name, date: selectedEvent.date }); setSelectedEvent(null); }}
    isStarred={!!starModalItem && starModalItem.id === selectedEvent.id}
  />
)}
    </main>
  );
}