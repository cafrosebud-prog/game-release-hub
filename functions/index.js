const functions = require("firebase-functions");
const admin = require("firebase-admin");
const fetch = require("node-fetch");

admin.initializeApp();
const db = admin.firestore();

const API_KEY = process.env.RAWG_API_KEY || "d6ce65409a234fce9dc89257bb23588d";
const thisYear = new Date().getFullYear();
const startDate = `${thisYear}-01-01`;
const endDate = `${thisYear}-12-31`;

exports.fetchGamesDaily = functions.pubsub
  .schedule("every 24 hours")
  .timeZone("America/New_York")
  .onRun(async (context) => {
    try {
      console.log("Fetching games for this year...");
      let url = `https://api.rawg.io/api/games?key=${API_KEY}&dates=${startDate},${endDate}&ordering=released&page_size=40`;
      let totalGames = 0;

      while (url) {
        const response = await fetch(url);
        const data = await response.json();

        if (!data.results) break;

        for (let game of data.results) {
          const snapshot = await db
            .collection("games")
            .where("title", "==", game.name)
            .get();

          if (snapshot.empty) {
            await db.collection("games").add({
              title: game.name,
              releaseDate: game.released || "",
              platforms: game.platforms ? game.platforms.map(p => p.platform.name) : [],
              coverImage: game.background_image || "",
            });
            totalGames++;
            console.log("Saved:", game.name);
          } else {
            console.log("Already exists:", game.name);
          }
        }

        url = data.next;
      }

      console.log(`Done! Total new games saved: ${totalGames}`);
    } catch (error) {
      console.error("Error in scheduled fetch:", error);
    }
  });