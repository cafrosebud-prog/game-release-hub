import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  if (!q) return NextResponse.json({ results: [] });

  const apiKey = process.env.RAWG_API_KEY;
  const res = await fetch(
    `https://api.rawg.io/api/games?key=${apiKey}&search=${encodeURIComponent(q)}&page_size=8`,
    { cache: "no-store" }
  );
  const data = await res.json();
  return NextResponse.json({ results: data.results ?? [] });
}