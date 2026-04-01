import { NextResponse } from "next/server";
 
type CalendarEvent = {
  id: string;
  name: string;
  date: string;
  type: "livestream" | "esports";
  source: string;
  url?: string;
  game?: string;
  beginAt?: string;
  tournament?: string;
  opponents?: string[];
};
 
const CURRENT_YEAR = new Date().getFullYear();
 
const normalizeDate = (value?: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().split("T")[0];
};
 
const parseCsv = (value?: string) =>
  (value || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
 
const fetchYouTubeEvents = async (): Promise<CalendarEvent[]> => {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const channelIds = parseCsv(process.env.YOUTUBE_CHANNEL_IDS);
  console.log("YouTube API key:", apiKey ? "exists" : "missing");
  console.log("YouTube channel IDs:", channelIds);
  if (!apiKey || channelIds.length === 0) return [];
 
  const events: CalendarEvent[] = [];
 
 for (let i = 0; i < channelIds.length; i++) {
  const channelId = channelIds[i];
    const url = new URL("https://www.googleapis.com/youtube/v3/search");
    url.searchParams.set("part", "snippet");
    url.searchParams.set("channelId", channelId);
    url.searchParams.set("eventType", "upcoming");
    url.searchParams.set("type", "video");
    url.searchParams.set("maxResults", "20");
    url.searchParams.set("key", apiKey);
 
    const res = await fetch(url.toString(), { cache: "no-store" });
    console.log("YouTube API status for", channelId, ":", res.status);
    if (!res.ok) continue;
    const data = await res.json();
    console.log("YouTube response for", channelId, ":", JSON.stringify(data).slice(0, 300));
    const items = data?.items ?? [];
 
    for (const item of items) {
      const date =
        normalizeDate(item?.snippet?.publishTime) ||
        normalizeDate(item?.snippet?.publishedAt);
      if (!date) continue;
      if (!date.startsWith(`${CURRENT_YEAR}-`)) continue;
      const videoId = item?.id?.videoId;
      if (!videoId) continue;
 
      events.push({
        id: `youtube-${videoId}`,
        name: item?.snippet?.title || "YouTube Livestream",
        date,
        type: "livestream",
        source: "YouTube",
        url: `https://www.youtube.com/watch?v=${videoId}`,
      });
    }
  }
 
  return events;
};
 
const fetchTwitchToken = async () => {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const clientSecret = process.env.TWITCH_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
 
  const tokenRes = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }),
    cache: "no-store",
  });
 
  if (!tokenRes.ok) return null;
  const tokenJson = await tokenRes.json();
  return tokenJson?.access_token || null;
};
 
const fetchTwitchEvents = async (): Promise<CalendarEvent[]> => {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const broadcasterIds = parseCsv(process.env.TWITCH_BROADCASTER_IDS);
  console.log("Twitch clientId:", clientId ? "exists" : "missing");
  console.log("Twitch broadcasterIds:", broadcasterIds);
  if (!clientId || broadcasterIds.length === 0) return [];
 
  const token = await fetchTwitchToken();
  console.log("Twitch token:", token ? "exists" : "missing");
  if (!token) return [];
 
  const events: CalendarEvent[] = [];
 
  for (const broadcasterId of broadcasterIds) {
    const url = new URL("https://api.twitch.tv/helix/schedule");
    url.searchParams.set("broadcaster_id", broadcasterId);
    url.searchParams.set("first", "25");
 
    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
        "Client-Id": clientId,
      },
      cache: "no-store",
    });
 
    console.log("Twitch schedule status for", broadcasterId, ":", res.status);
    if (!res.ok) continue;
    const data = await res.json();
    const segments = data?.data?.segments ?? [];
 
    for (const seg of segments) {
      const date = normalizeDate(seg?.start_time);
      if (!date || !date.startsWith(`${CURRENT_YEAR}-`)) continue;
 
      events.push({
        id: `twitch-${seg?.id || `${broadcasterId}-${date}`}`,
        name: seg?.title || "Twitch Livestream",
        date,
        type: "livestream",
        source: "Twitch",
        url: seg?.url || "",
      });
    }
  }
 
  return events;
};
 
const fetchEsportsEvents = async (): Promise<CalendarEvent[]> => {
  const apiKey = process.env.PANDASCORE_API_KEY;
  if (!apiKey) return [];
 
  const now = new Date().toISOString();
  const url = new URL("https://api.pandascore.co/matches/upcoming");
  url.searchParams.set("sort", "begin_at");
  url.searchParams.set("per_page", "30");
  url.searchParams.set("range[begin_at]", `${now},${CURRENT_YEAR}-12-31T23:59:59Z`);
 
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${apiKey}` },
    cache: "no-store",
  });
  if (!res.ok) return [];
 
  const data = await res.json();
  const events: CalendarEvent[] = [];
 
  for (const match of data ?? []) {
    const date = normalizeDate(match?.begin_at);
    if (!date || !date.startsWith(`${CURRENT_YEAR}-`)) continue;
 
    events.push({
  id: `esports-${match?.id}`,
  name: match?.name || `${match?.videogame?.name || "Esports"} match`,
  date,
  type: "esports",
  source: "PandaScore",
  url: match?.official_stream_url || "",
  game: match?.videogame?.name || "",
  beginAt: match?.begin_at || "",
  tournament: match?.tournament?.name || "",
  opponents: (match?.opponents ?? []).map((o: any) => o?.opponent?.name).filter(Boolean),
});
  }
 
  return events;
};
 
export async function GET() {
  try {
    const [youtube, twitch, esports] = await Promise.all([
      fetchYouTubeEvents(),
      fetchTwitchEvents(),
      fetchEsportsEvents(),
    ]);
 
    const merged = [...youtube, ...twitch, ...esports];
    const unique = Array.from(new Map(merged.map((event) => [event.id, event])).values());
 
    return NextResponse.json({
      results: unique,
      sources: {
        youtube: youtube.length,
        twitch: twitch.length,
        esports: esports.length,
      },
    });
  } catch (err) {
    console.error("Events route error:", err);
    return NextResponse.json({ results: [], error: "Failed to fetch events" }, { status: 200 });
  }
}