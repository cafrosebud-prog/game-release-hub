import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Missing game id" }, { status: 400 });
  }

  const apiKey = process.env.RAWG_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Missing RAWG API key" }, { status: 500 });
  }

  const res = await fetch(
  `https://api.rawg.io/api/games/${id}?key=${apiKey}&language=eng`,
  { cache: "force-cache" }
);

  if (!res.ok) {
    return NextResponse.json({ error: "Failed to fetch from RAWG" }, { status: 500 });
  }

  const data = await res.json();
  return NextResponse.json(data);
}