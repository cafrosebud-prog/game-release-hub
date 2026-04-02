"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "../firebase";
import { doc, setDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

const ESPORTS_GAMES = [
  { key: "league-of-legends", label: "League of Legends" },
  { key: "valorant", label: "Valorant" },
  { key: "counter-strike-2", label: "Counter-Strike 2" },
  { key: "dota-2", label: "Dota 2" },
  { key: "rocket-league", label: "Rocket League" },
  { key: "overwatch-2", label: "Overwatch 2" },
  { key: "apex-legends", label: "Apex Legends" },
];

const STREAMING_PLATFORMS = [
  { key: "twitch", label: "Twitch", color: "#9146ff" },
  { key: "youtube", label: "YouTube", color: "#ff0000" },
  { key: "both", label: "Both", color: "#0070f3" },
];

const GAMING_PLATFORMS = [
  { key: "playstation", label: "PlayStation", color: "#172554" },
  { key: "xbox", label: "Xbox", color: "#14532d" },
  { key: "pc", label: "PC", color: "#374151" },
  { key: "switch", label: "Switch", color: "#7f1d1d" },
];

type Step = 1 | 2 | 3 | 4 | 5;

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);

  // Step 1 - Games
  const [selectedGames, setSelectedGames] = useState<string[]>([]);
  const [gameSearch, setGameSearch] = useState("");
  const [gameSearchResults, setGameSearchResults] = useState<Array<{ id: number; name: string }>>([]);
  const [gameSearchLoading, setGameSearchLoading] = useState(false);
  const [newReleases, setNewReleases] = useState<Array<{ id: number; name: string }>>([]);

  // Step 2 - Esports games
  const [selectedEsportsGames, setSelectedEsportsGames] = useState<string[]>([]);

  // Step 3 - Streaming
  const [streamingPlatform, setStreamingPlatform] = useState<string>("");

  // Step 4 - Gaming platforms
  const [gamingPlatforms, setGamingPlatforms] = useState<string[]>([]);

  // Step 5 - Timezone
  const [timezone, setTimezone] = useState<string>(Intl.DateTimeFormat().resolvedOptions().timeZone);

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) router.push("/login");
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const fetchNewReleases = async () => {
      try {
        const res = await fetch("/api/game-search?q=2026");
        const data = await res.json();
        setNewReleases(data.results?.slice(0, 12) ?? []);
      } catch {
        setNewReleases([]);
      }
    };
    fetchNewReleases();
  }, []);

  const searchGames = async (query: string) => {
    if (!query.trim()) {
      setGameSearchResults([]);
      return;
    }
    setGameSearchLoading(true);
    try {
      const res = await fetch(`/api/game-search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setGameSearchResults(data.results?.slice(0, 8) ?? []);
    } catch {
      setGameSearchResults([]);
    }
    setGameSearchLoading(false);
  };

  const toggle = (item: string, list: string[], setList: (v: string[]) => void) => {
    setList(list.includes(item) ? list.filter(i => i !== item) : [...list, item]);
  };

  const handleFinish = async () => {
    const user = auth.currentUser;
    if (!user) return;
    setSaving(true);
    await setDoc(doc(db, "users", user.uid), {
      onboardingComplete: true,
      favoriteGames: selectedGames,
      favoriteEsportsGames: selectedEsportsGames,
      streamingPlatform,
      gamingPlatforms,
      timezone,
    });
    router.push("/?view=mine");
  };

  const chipStyle = (selected: boolean, color?: string) => ({
    padding: "8px 14px",
    borderRadius: "999px",
    border: `1.5px solid ${selected ? (color || "#0070f3") : "#374151"}`,
    backgroundColor: selected ? (color || "#0070f3") + "33" : "#1f2937",
    color: selected ? "#ffffff" : "#9ca3af",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: selected ? "700" : "400",
    transition: "all 0.15s",
  } as React.CSSProperties);

  const displayedGames = gameSearch.trim() ? gameSearchResults : newReleases;

  return (
    <div style={{
      minHeight: "100vh",
      backgroundColor: "#0a0a0a",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "Arial, sans-serif",
      padding: "20px",
    }}>
      <div style={{
        backgroundColor: "#111",
        border: "1px solid #232323",
        borderRadius: "12px",
        padding: "40px",
        width: "100%",
        maxWidth: "600px",
      }}>
        {/* Progress bar */}
        <div style={{ display: "flex", gap: 6, marginBottom: 32 }}>
          {[1, 2, 3, 4, 5].map(s => (
            <div key={s} style={{
              flex: 1,
              height: 4,
              borderRadius: 999,
              backgroundColor: s <= step ? "#0070f3" : "#1f2937",
              transition: "background 0.3s",
            }} />
          ))}
        </div>

        {/* Step 1 - Favorite Games */}
        {step === 1 && (
          <>
            <h2 style={{ color: "#fff", marginBottom: 8 }}>Welcome to The Players Hub! 🎮</h2>
            <p style={{ color: "#9ca3af", marginBottom: 16, fontSize: 14 }}>
              Select upcoming games you're excited about, or search for any game.
            </p>

            <input
              type="text"
              placeholder="Search for a game..."
              value={gameSearch}
              onChange={e => {
                setGameSearch(e.target.value);
                searchGames(e.target.value);
              }}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "6px",
                border: "1px solid #374151",
                backgroundColor: "#1f2937",
                color: "#fff",
                fontSize: "14px",
                marginBottom: 16,
                boxSizing: "border-box",
              }}
            />

            {gameSearchLoading && (
              <p style={{ color: "#9ca3af", fontSize: 13, marginBottom: 8 }}>Searching...</p>
            )}

            {!gameSearch.trim() && newReleases.length > 0 && (
              <p style={{ color: "#9ca3af", fontSize: 12, marginBottom: 8 }}>
                🔥 Upcoming 2026 releases:
              </p>
            )}

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
              {displayedGames.map(game => (
                <button
                  key={game.id}
                  onClick={() => {
                    if (!selectedGames.includes(game.name)) {
                      setSelectedGames(prev => [...prev, game.name]);
                    }
                  }}
                  style={chipStyle(selectedGames.includes(game.name))}
                >
                  {selectedGames.includes(game.name) ? "✓ " : ""}{game.name}
                </button>
              ))}
            </div>

            {selectedGames.length > 0 && (
              <div>
                <p style={{ color: "#9ca3af", fontSize: 12, marginBottom: 8 }}>Selected:</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                  {selectedGames.map(game => (
                    <button
                      key={game}
                      onClick={() => setSelectedGames(prev => prev.filter(g => g !== game))}
                      style={chipStyle(true)}
                    >
                      {game} ✕
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Step 2 - Esports Games */}
        {step === 2 && (
          <>
            <h2 style={{ color: "#fff", marginBottom: 8 }}>Follow Esports Games 🏆</h2>
            <p style={{ color: "#9ca3af", marginBottom: 24, fontSize: 14 }}>
              Select esports games you want to follow — we'll show you upcoming matches.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 32 }}>
              {ESPORTS_GAMES.map(game => (
                <button
                  key={game.key}
                  onClick={() => toggle(game.label, selectedEsportsGames, setSelectedEsportsGames)}
                  style={chipStyle(selectedEsportsGames.includes(game.label))}
                >
                  {selectedEsportsGames.includes(game.label) ? "✓ " : ""}{game.label}
                </button>
              ))}
            </div>
          </>
        )}

        {/* Step 3 - Streaming Platform */}
        {step === 3 && (
          <>
            <h2 style={{ color: "#fff", marginBottom: 8 }}>Preferred Streaming Platform 📺</h2>
            <p style={{ color: "#9ca3af", marginBottom: 24, fontSize: 14 }}>
              Where do you watch most of your gaming content?
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 32 }}>
              {STREAMING_PLATFORMS.map(p => (
                <button
                  key={p.key}
                  onClick={() => setStreamingPlatform(p.key)}
                  style={chipStyle(streamingPlatform === p.key, p.color)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </>
        )}

        {/* Step 4 - Gaming Platforms */}
        {step === 4 && (
          <>
            <h2 style={{ color: "#fff", marginBottom: 8 }}>Gaming Platforms 🕹️</h2>
            <p style={{ color: "#9ca3af", marginBottom: 24, fontSize: 14 }}>
              Which platforms do you play on?
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 32 }}>
              {GAMING_PLATFORMS.map(p => (
                <button
                  key={p.key}
                  onClick={() => toggle(p.key, gamingPlatforms, setGamingPlatforms)}
                  style={chipStyle(gamingPlatforms.includes(p.key), p.color)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </>
        )}

        {/* Step 5 - Timezone */}
        {step === 5 && (
          <>
            <h2 style={{ color: "#fff", marginBottom: 8 }}>Your Timezone 🌍</h2>
            <p style={{ color: "#9ca3af", marginBottom: 24, fontSize: 14 }}>
              Select your timezone so release dates and stream times are accurate for you.
            </p>
            <select
              value={timezone}
              onChange={e => setTimezone(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "6px",
                border: "1px solid #374151",
                backgroundColor: "#1f2937",
                color: "#ffffff",
                fontSize: "14px",
                marginBottom: 32,
              }}
            >
              {Intl.supportedValuesOf("timeZone").map(tz => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </>
        )}

        {/* Navigation */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {step > 1 ? (
            <button
              onClick={() => setStep((step - 1) as Step)}
              style={{
                padding: "10px 20px",
                backgroundColor: "#1f2937",
                color: "#fff",
                border: "1px solid #374151",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {step < 5 ? (
            <button
              onClick={() => setStep((step + 1) as Step)}
              style={{
                padding: "10px 20px",
                backgroundColor: "#0070f3",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "700",
              }}
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleFinish}
              disabled={saving}
              style={{
                padding: "10px 20px",
                backgroundColor: "#0070f3",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                cursor: saving ? "not-allowed" : "pointer",
                fontSize: "14px",
                fontWeight: "700",
              }}
            >
              {saving ? "Saving..." : "Finish Setup"}
            </button>
          )}
        </div>

        <p style={{ color: "#6b7280", fontSize: "12px", textAlign: "center", marginTop: 16 }}>
          You can skip any step — just click Next
        </p>
      </div>
    </div>
  );
}