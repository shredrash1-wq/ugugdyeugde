// recommendation.js

function getRecommendedProductIds(userId) {
  const db = firebase.database();
  const productPath = "Products";

  // If user is not logged in
  if (!userId || userId === "Null") {
    return db.ref(productPath).once("value").then(snapshot => {
      const allProducts = snapshot.val();
      if (!allProducts) return [];
      return generatePopularityRecommendations(allProducts);
    }).catch(err => {
      console.error("❌ Recommendation error (public):", err);
      return [];
    });
  }

  // If user is logged in, get interaction-based recommendations
  const userPath = `Users/${userId}/Interaction`;

  return Promise.all([
    db.ref(userPath).once("value"),
    db.ref(productPath).once("value")
  ]).then(([userSnap, productSnap]) => {
    const userInteractions = userSnap.val();
    const allProducts = productSnap.val();

    if (!allProducts) return [];

    if (userInteractions) {
      const topViewed = getTopProducts(userInteractions, "Viewed Products", 3);
      const topSpentTime = getTopProducts(userInteractions, "Spent Time Products", 3);
      return generateRecommendations(topViewed, topSpentTime, allProducts, userInteractions);
    } else {
      return generatePopularityRecommendations(allProducts);
    }
  }).catch(err => {
    console.error("❌ Recommendation error:", err);
    return [];
  });
}
  
  function getTopProducts(interactions, metric, limit = 3) {
    const list = interactions[metric] || {};
    const sorted = Object.entries(list).sort((a, b) => b[1] - a[1]);
    return sorted.slice(0, limit).map(([id]) => id);
  }
  
  function generateRecommendations(topViewed, topSpentTime, allProducts, userInteractions) {
    const recommendationScores = {};
    const userGenres = Object.keys(userInteractions["Genre"] || {});
    const topCategories = Object.keys(userInteractions["Category"] || {});
    const topDevelopers = Object.keys(userInteractions["Info Developer"] || {});
    const topPublishers = Object.keys(userInteractions["Info Publisher"] || {});
    const topRatings = Object.keys(userInteractions["Info Ratings"] || {});
    const topCombined = Array.from(new Set([...topViewed, ...topSpentTime]));
  
    Object.entries(allProducts).forEach(([productId, product]) => {
      if (topCombined.includes(productId)) return;
  
      let score = 0;
      if (userGenres.includes(product["Genre"])) score += 3;
      const category = (product["Category"] || "").replace("/", "{SL}");
      if (topCategories.includes(category)) score += 3;
  
      const info = JSON.parse(product["INFO"] || "[]");
      if (topDevelopers.includes(info[0])) score += 3;
      if (topPublishers.includes(info[1])) score += 3;
      if (topRatings.includes(info[2])) score += 3;
  
      recommendationScores[productId] = score;
    });
  
    const sorted = Object.entries(recommendationScores).sort((a, b) => b[1] - a[1]);
    const recommended = sorted.map(([id]) => id);
    const final = recommended.slice(0, 75);
  
    topCombined.forEach((id) => {
      const pos = Math.floor(Math.random() * Math.min(20, final.length));
      final.splice(pos, 0, id);
    });
  
    const top20 = final.slice(0, 20);
    const rest = final.slice(20);
    shuffleArray(rest);
  
    return [...top20, ...rest].slice(0, 80);
  }
  
  function generatePopularityRecommendations(allProducts) {
    const scores = {};
  
    Object.entries(allProducts).forEach(([id, p]) => {
      const sold = parseInt(p["Sold"]) || 0;
      const views = parseInt(p["Views"]) || 0;
      scores[id] = sold * 2 + views;
    });
  
    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const ids = sorted.map(([id]) => id);
    const top3 = shuffleArray(ids.slice(0, 3));
    const next77 = ids.slice(3, 80);
    const first20 = shuffleArray([...top3, ...next77.slice(0, 17)]);
    return [...first20, ...next77.slice(17)];
  }
  
  function shuffleArray(arr) {
    return arr.sort(() => Math.random() - 0.5);
  }
  