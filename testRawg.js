// testRawg.js
import fetch from "node-fetch";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const API_KEY = process.env.RAWG_API_KEY || "d6ce65409a234fce9dc89257bb23588d";

async function testRAWG() {
  const year = new Date().getFullYear();
  let url = `https://api.rawg.io/api/games?key=${API_KEY}&dates=${year}-01-01,${year}-12-31&ordering=released&page_size=40`;
  const allGames = [];

  try {
    while (url) {
      const response = await fetch(url);
      const data = await response.json();
      if (!data.results) break;
      allGames.push(...data.results);
      url = data.next;
    }
    if (allGames.length === 0) {
      console.log("No games found for this year. Check your dates or API key.");
      return;
    }
    // Print a summary of release months
    const months = allGames.map(g => g.released ? g.released.slice(0,7) : null).filter(Boolean);
    const monthCounts = months.reduce((acc, m) => { acc[m] = (acc[m]||0)+1; return acc; }, {});
    console.log("Games by month in", year, ":");
    Object.entries(monthCounts).forEach(([month, count]) => {
      console.log(`${month}: ${count}`);
    });
    // Optionally print a few sample games
    console.log("Sample games:", allGames.slice(0,5).map(g => `${g.name} (${g.released})`));
  } catch (error) {
    console.error("Error fetching RAWG API:", error);
  }
}

testRAWG();