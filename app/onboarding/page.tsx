"use client";
import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "../firebase";
import { doc, setDoc } from "firebase/firestore";

const GAMES = [
  "Call of Duty", "Fortnite", "Minecraft", "Elden Ring", "GTA VI",
  "Cyberpunk 2077", "The Legend of Zelda", "Halo", "FIFA", "NBA 2K",
  "Genshin Impact", "Honkai: Star Rail", "Zenless Zone Zero", "Valorant",
  "League of Legends", "Apex Legends", "Overwatch 2", "Diablo IV",
  "Starfield", "Baldur's Gate 3",
];

const TEAMS = [
  "Team Liquid", "Cloud9", "FaZe Clan", "NaVi", "G2 Esports",
  "100 Thieves", "TSM", "Evil Geniuses", "Fnatic", "T1",
  "Sentinels", "NRG", "OpTic Gaming", "LOUD", "Team Vitality",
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
  const [selectedGames, setSelectedGames] = useState<string[]>([]);
  const [gameSearch, setGameSearch] = useState("");
const [gameSearchResults, setGameSearchResults] = useState<Array<{id: number; name: string}>>([]);
const [gameSearchLoading, setGameSearchLoading] = useState(false);
const [newReleases, setNewReleases] = useState<Array<{id: number; name: string}>>([]);
useEffect(() => {
  const fetchNewReleases = async () => {
    try {
      const res = await fetch("/api/game-search?q=2026&new=true");
      const data = await res.json();
      setNewReleases(data.results?.slice(0, 12) ?? []);
    } catch {
      setNewReleases([]);
    }
  };
  fetchNewReleases();
}, []);
const searchGames = async (query: string) => {
  if (!query.trim()) { setGameSearchResults([]); return; }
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
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [streamingPlatform, setStreamingPlatform] = useState<string>("");
  const [gamingPlatforms, setGamingPlatforms] = useState<string[]>([]);
  const [timezone, setTimezone] = useState<string>(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
  const unsub = onAuthStateChanged(auth, (user) => {
    if (!user) router.push("/login");
  });
  return () => unsub();
}, []);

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
  favoriteTeams: selectedTeams,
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

       {step === 1 && (
  <>
    <h2 style={{ color: "#fff", marginBottom: 8 }}>Welcome to The Players Hub! 🎮</h2>
    <p style={{ color: "#9ca3af", marginBottom: 16, fontSize: 14 }}>
      Search for your favorite games to personalize your calendar.
    </p>
    <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
      <input
        type="text"
        placeholder="Search games..."
        value={gameSearch}
        onChange={e => {
          setGameSearch(e.target.value);
          searchGames(e.target.value);
        }}
        style={{
          flex: 1,
          padding: "10px 12px",
          borderRadius: "6px",
          border: "1px solid #374151",
          backgroundColor: "#1f2937",
          color: "#fff",
          fontSize: "14px",
        }}
      />
    </div>
   {gameSearchLoading && <p style={{ color: "#9ca3af", fontSize: 13 }}>Searching...</p>}
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
      {gameSearchResults.map(game => (
        <button
          key={game.id}
          onClick={() => {
            if (!selectedGames.includes(game.name)) {
              setSelectedGames(prev => [...prev, game.name]);
            }
          }}
          style={chipStyle(selectedGames.includes(game.name))}
        >{gameSearchResults.length === 0 && !gameSearchLoading && newReleases.length > 0 && (
  <div style={{ marginBottom: 16 }}>
    <p style={{ color: "#9ca3af", fontSize: 12, marginBottom: 8 }}>
      🔥 Upcoming releases — click to add:
    </p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {newReleases.map(game => (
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
  </div>
)}
          {selectedGames.includes(game.name) ? "✓ " : ""}{game.name}
        </button>
      ))}
    </div>
    {selectedGames.length > 0 && (
      <div>
        <p style={{ color: "#9ca3af", fontSize: 12, marginBottom: 8 }}>Selected games:</p>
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

        {step === 2 && (
          <>
            <h2 style={{ color: "#fff", marginBottom: 8 }}>Favorite Esports Teams 🏆</h2>
            <p style={{ color: "#9ca3af", marginBottom: 24, fontSize: 14 }}>
              Select teams you want to follow.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 32 }}>
              {TEAMS.map(team => (
                <button
                  key={team}
                  onClick={() => toggle(team, selectedTeams, setSelectedTeams)}
                  style={chipStyle(selectedTeams.includes(team))}
                >
                  {team}
                </button>
              ))}
            </div>
          </>
        )}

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
        {/* Navigation buttons */}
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