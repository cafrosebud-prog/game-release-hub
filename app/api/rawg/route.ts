import { NextResponse } from "next/server";

export async function GET() {
  try {
    const key = process.env.RAWG_API_KEY;
    if (!key) {
      console.error("RAWG_API_KEY not set");
      return NextResponse.json({ error: "RAWG_API_KEY not set", results: [] });
    }

    const year = new Date().getFullYear();
    let url = `https://api.rawg.io/api/games?dates=${year}-01-01,${year}-12-31&ordering=released&page_size=40&key=${key}`;

    const allGames = [];

    // Follow pagination using the API's `next` field instead of hard-coded pages
    while (url) {
      const res = await fetch(url);
      const data = await res.json();
      if (!data || !data.results) break;
      allGames.push(...data.results);
      url = data.next || null;
    }

    console.log("Total games fetched:", allGames.length);

    return NextResponse.json({ results: allGames });
  } catch (err) {
    console.error("Route error:", err);
    return NextResponse.json({ error: "Failed to fetch games", results: [] });
  }
}