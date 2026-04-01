import fetch from "node-fetch";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const API_KEY = process.env.RAWG_API_KEY || "d6ce65409a234fce9dc89257bb23588d";
const year = new Date().getFullYear();
const startDate = `${year}-01-01`;
const endDate = `${year}-12-31`;

async function fetchThisYearGames() {
  try {
    const url = `https://api.rawg.io/api/games?key=${API_KEY}&dates=${startDate},${endDate}&ordering=released&page_size=40`;
    const response = await fetch(url);
    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      console.log("No games found for this year. Check your dates or API key.");
      return;
    }

    console.log("Games releasing this year:");
    data.results.forEach(game => {
      console.log(`${game.name} - Release Date: ${game.released}`);
    });
  } catch (error) {
    console.error("Error fetching games:", error);
  }
}

fetchThisYearGames();