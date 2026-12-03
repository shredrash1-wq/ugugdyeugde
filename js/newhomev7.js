let recommendedProducts;

// Utility: Run after DOM is ready
function onDOMReady(callback) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", callback);
  } else {
    callback();
  }
}

// ✅ Shared logic for restoring UI
function restoreNonUserContent() {
  const bannerWrapper = document.getElementById("swiperBannerWrapper");
  let restored = false;

  if (bannerWrapper && sessionStorage.getItem("bannersHTML")) {
    bannerWrapper.innerHTML = sessionStorage.getItem("bannersHTML");
    new Swiper(".main-banner", {
      loop: true,
      autoplay: { delay: 4000, disableOnInteraction: false },
      pagination: { el: ".swiper-pagination", clickable: true },
      navigation: {
        nextEl: ".swiper-button-next",
        prevEl: ".swiper-button-prev"
      }
    });
    restored = true;
  }

  const sections = [
    ["gameKeysHTML", ".product-game-keys", loadGamesKeysProducts],
    ["randomKeysHTML", ".product-random-keys", loadRandomKeysProducts],
    ["topupHTML", ".product-topup", loadTopupProducts],
    ["bestSellersHTML", ".product-best-sellings", loadBestSellers]
  ];

  sections.forEach(([key, selector, fetchFunction]) => {
    const container = document.querySelector(selector);
    const savedHTML = sessionStorage.getItem(key);

    if (container && savedHTML) {
      container.innerHTML = savedHTML;
      rebindCardClicks(selector);
      bindScrollArrowEvents();
      restored = true;
    } else {
      fetchFunction();
      bindScrollArrowEvents();
    }
  });

  // Scroll restore
  const savedScroll = parseInt(sessionStorage.getItem("scrollPos"));
  if (!isNaN(savedScroll)) {
    window.scrollTo(0, savedScroll);
    restored = true;
  }

  // Scroll slider arrows
  document.querySelectorAll(".scroll-slider").forEach(wrapper => {
    const container = wrapper.querySelector(".product-row");
    const leftBtn = wrapper.querySelector(".scroll-arrow.left");
    const rightBtn = wrapper.querySelector(".scroll-arrow.right");

    updateScrollButtons(container, leftBtn, rightBtn);
    container.addEventListener("scroll", () =>
      updateScrollButtons(container, leftBtn, rightBtn)
    );
    window.addEventListener("resize", () =>
      updateScrollButtons(container, leftBtn, rightBtn)
    );
  });

  if (restored) {
    sessionStorage.removeItem("scrollPos");
    sessionStorage.removeItem("bannersHTML");
    sessionStorage.removeItem("gameKeysHTML");
    sessionStorage.removeItem("randomKeysHTML");
    sessionStorage.removeItem("topupHTML");
    sessionStorage.removeItem("bestSellersHTML");
  }
}

// ✅ On DOM ready, do everything that doesn’t need userId
onDOMReady(() => {
  restoreNonUserContent();

  // Fetch config and initialize Firebase, just for userId
  fetch("https://shoppystorenp.com/myapp/firebase-config")
    .then(res => res.json())
    .then(firebaseConfig => {
      if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
      }

      firebase.auth().onAuthStateChanged(user => {
        const userId = user ? user.uid : "Null";
        const container = document.querySelector(".product-recommend");
        const savedHTML = sessionStorage.getItem("recommendHTML");

        if (container && savedHTML) {
          container.innerHTML = savedHTML;
          rebindCardClicks(".product-recommend");
        } else {
          getRecommendedProducts(userId);
        }

        // Optional: clear recommendHTML on reload if needed
        sessionStorage.removeItem("recommendHTML");
      });
    })
    .catch(err => {
      console.error("Firebase initialization failed:", err);
    });

    const bannerContainer = document.querySelector('.main-glass-banner');
  const heroContentObj = document.getElementById("heroBannerContent");

  if (heroContentObj && mockApiData.length > 0) {
    setupHeroDots();
    
    // Inject first slide instantly on load wrapped in the new .hero-slide-item
    const firstData = mockApiData[0];
    heroContentObj.className = `hero-inner-wrapper`; // Track class only
    heroContentObj.innerHTML = `
      <div class="hero-slide-item ${firstData.layoutType}">
        <div class="dyn-content-area">${buildContentBlocks(firstData.contentBlocks)}</div>
        <div class="dyn-visual-area">${buildVisualWidget(firstData.visualWidget)}</div>
      </div>
    `;
    
    startHeroBanner();

    // --- MOBILE SWIPE LOGIC ---
    let touchStartX = 0;
    let touchEndX = 0;

    if (bannerContainer) {
      bannerContainer.addEventListener('touchstart', e => {
        touchStartX = e.changedTouches[0].screenX;
      }, {passive: true});

      bannerContainer.addEventListener('touchend', e => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
      }, {passive: true});
    }

    function handleSwipe() {
      const swipeThreshold = 50; 
      if (touchStartX - touchEndX > swipeThreshold) {
        nextHeroSlide(); 
        startHeroBanner(); 
      }
      if (touchEndX - touchStartX > swipeThreshold) {
        prevHeroSlide(); 
        startHeroBanner(); 
      }
    }
  }
});


async function getRecommendedProducts(userId) {
  try {
    const response = await fetch("https://shoppystorenp.com/myapp/recommendations-webtophome", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ UserID: userId })
    });

    const data = await response.json();

    if (data.recommended && Array.isArray(data.recommended)) {
      recommendedProducts=  data.recommended;
      renderProducts(recommendedProducts, "product-recommend");
    } else {
      console.warn("No recommended products found.");
      return [];
    }
  } catch (error) {
    console.error("Failed to fetch recommendations:", error);
    return [];
  }
}

async function loadBestSellers() {
  try {
    const response = await fetch("https://shoppystorenp.com/myapp/best-sellers");
    const data = await response.json();

    if (Array.isArray(data.best_sellers)) {
      renderProducts(data.best_sellers, "product-best-sellings");
    } else {
      console.warn("⚠️ No products found");
    }
  } catch (error) {
    console.error("❌ Failed to load best sellers:", error);
  }
}

async function loadGamesKeysProducts() {
  try {
    const response = await fetch("https://shoppystorenp.com/myapp/get-game-keys", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });
    
    const data = await response.json();

    if (Array.isArray(data.products) && data.products.length > 0) {
      renderProducts(data.products, "product-game-keys");

    } else {
      console.warn("⚠️ No products found");
    }
  } catch (error) {
    console.error("❌ Failed to load game keys product:", error);
  }
}

async function loadRandomKeysProducts() {
  try {
    const response = await fetch("https://shoppystorenp.com/myapp/get-random-keys", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });
    
    const data = await response.json();

    if (Array.isArray(data.products) && data.products.length > 0) {
      renderProducts(data.products, "product-random-keys");

    } else {
      console.warn("⚠️ No products found");
    }
  } catch (error) {
    console.error("❌ Failed to load game keys product:", error);
  }
}

async function loadTopupProducts() {
  try {
    const response = await fetch("https://shoppystorenp.com/myapp/get-topup-products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });
    
    const data = await response.json();

    if (Array.isArray(data.products) && data.products.length > 0) {
      renderProducts(data.products, "product-topup");
    } else {
      console.warn("⚠️ No products found");
    }
  } catch (error) {
    console.error("❌ Failed to load topup product:", error);
  }
}

document.querySelectorAll(".scroll-slider").forEach(wrapper => {
  const container = wrapper.querySelector(".product-row");
  const leftBtn = wrapper.querySelector(".scroll-arrow.left");
  const rightBtn = wrapper.querySelector(".scroll-arrow.right");

  updateScrollButtons(container, leftBtn, rightBtn);

  // Watch scroll changes
  container.addEventListener("scroll", () => {
    updateScrollButtons(container, leftBtn, rightBtn);
  });

  // Also on resize
  window.addEventListener("resize", () => {
    updateScrollButtons(container, leftBtn, rightBtn);
  });
});

async function renderProducts(products, selector, isListView = false) {
  const container = document.querySelector(`.${selector}`);
  if (!container) return;

  container.innerHTML = ""; // clear old content

  // Fetch current campaign info
  let campaignInfo = null;
  let ThemeColor = null;
  try {
    const res = await fetch("https://shoppystorenp.com/campaigns/get-campaign-info");
    if (res.ok) campaignInfo = await res.json();
    ThemeColor = campaignInfo.ThemeColor.replaceAll('"', '');
  } catch (err) {
    console.error("Failed to fetch campaign info:", err);
  }

  const now = new Date();

  products.forEach(p => {
    const card = document.createElement("a"); 
    card.className = "card";
    card.dataset.id = p.id;
    card.href = `product/page/${p.id}`;

    const salePrice = p["sale price"] ?? 0;
    const isOnSale = salePrice > 0 && salePrice < p.price;
    let priceNow = isOnSale ? salePrice : p.price;
    const discountPercent = isOnSale
      ? Math.round(((p.price - salePrice) / p.price) * 100)
      : 0;

    const [mainCategory, subCategory] = (p.meta || "").split("/");
    const platform = p.platform || "";
    const formattedMeta = [subCategory, platform].filter(Boolean).join(" • ");
    let rawUrl = isListView ? p.image : (p.sqimage || p.image);
    const imageUrl = `https://wsrv.nl/?url=${encodeURIComponent(rawUrl)}&w=300&output=webp&q=80`;

    // Campaign badge & price logic
    let campaignBadge = "";
    let showGradientPrice = false;

    if (p.campaignPrice && campaignInfo) {
      const start = new Date(campaignInfo.startDate);
      const end = new Date(campaignInfo.endDate);

      if (now < start) {
        // Campaign hasn't started yet → show countdown + campaign price badge
        const diff = start - now;
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        let countdownStr = "";
        if (days > 0) countdownStr = `${days}d ${hours}h`;
        else if (hours > 0) countdownStr = `${hours}h ${minutes}m`;
        else countdownStr = `${minutes}m ${seconds}s`;

        campaignBadge = `
  <style>
    @keyframes gradientMoveText {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
  </style>
  <div style="display:flex;justify-content:space-between;align-items:center;width:100%;border-radius:4px;margin-bottom:3px;font-weight:bold;padding:2px 2px;">
    <span class="campaign-text" style="
      background: linear-gradient(270deg,${ThemeColor});
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-size: 600% 600%;
      animation: gradientMoveText 4s ease infinite;
      font-size:15px;
    ">Rs. ${p.campaignPrice}</span>
    <span class="campaign-text" style="
      background: linear-gradient(270deg,${ThemeColor});
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-size: 600% 600%;
      animation: gradientMoveText 4s ease infinite;
      font-size:12px;
    ">Starts in ${countdownStr}</span>
  </div>
`;
      } else if (now >= start && now <= end) {
        priceNow = p.campaignPrice;
        showGradientPrice = true;
      }
    }

    card.innerHTML = `
      <div class="card-image-wrap">
        <img src="${imageUrl}" alt="${p.Name}" loading="lazy" />
        ${isOnSale && !(p.campaignPrice && now >= new Date(campaignInfo.startDate) && now <= new Date(campaignInfo.endDate))
          ? `<div class="badge">-${discountPercent}%</div>` 
          : ""}
        <div class="card-hover-actions">
          <button type="button" class="card-action-btn card-action-wishlist" data-id="${p.id}" onclick="toggleQuickWishlist('${p.id}', event, this)">
            <i class="fa-regular fa-heart"></i> <span class="wishlist-btn-label">Add to Wishlist</span>
          </button>
          <button type="button" class="card-action-btn card-action-view">
            <i class="fa-regular fa-eye"></i> View Details
          </button>
        </div>
      </div>
      <div class="card-content">
        ${campaignBadge || ""}
        <div class="card-title" title="${p.Name}">${p.Name}</div>
        <div class="card-meta">${formattedMeta}</div>
        <div class="card-price-row">
          <div class="card-price">
            ${showGradientPrice 
              ? `<span style="background: linear-gradient(90deg,${ThemeColor});-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-weight:bold;">Rs. ${priceNow}</span>
                 <span style="text-decoration: line-through; color: #888; margin-left: 6px;">Rs. ${p.price}</span>`
              : `Rs. ${priceNow} ${isOnSale ? `<span class="card-strike">Rs. ${p.price}</span>` : ""}`}
          </div>
        </div>
      </div>
    `;

    // Reflect current wishlist state on the button as soon as it's in the DOM
    if (typeof cachedWishlistData !== "undefined" && cachedWishlistData[p.id]) {
      const wBtn = card.querySelector(".card-action-wishlist");
      if (wBtn) setWishlistBtnState(wBtn, true);
    }


    card.addEventListener('click', (e) => {
      e.preventDefault(); // Stop the browser from its default link click
      goToPageWithParams(`product/page/${p.id}`); // Run your special function
    });

    container.appendChild(card);
  });
}


// ✅ Quick "Add to Cart" from a product card (homepage grids)
// Wires into an existing global add-to-cart handler if one is already
// defined elsewhere on the site (e.g. window.addToCart / window.addProductToCart).
// If no such handler exists yet, it safely falls back to opening the product
// page so the purchase flow still works end-to-end — nothing is broken.
function quickAddToCart(productId, event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  if (typeof window.addToCart === "function") {
    window.addToCart(productId);
    showQuickAddToast();
  } else if (typeof window.addProductToCart === "function") {
    window.addProductToCart(productId);
    showQuickAddToast();
  } else {
    goToPageWithParams(`product/page/${productId}`);
  }
}

function showQuickAddToast() {
  let toast = document.getElementById("quickAddToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "quickAddToast";
    toast.className = "quick-add-toast";
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<i class="fa-solid fa-circle-check"></i> Added to cart`;
  toast.classList.add("show");
  clearTimeout(window._quickAddToastTimer);
  window._quickAddToastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 1800);
}

// ============================================================
// WISHLIST — quick add/remove from the product card hover button
// Requires userId (set in script.js via firebase.auth) and
// cachedWishlistData (also from script.js) to already be loaded.
// ============================================================

// Paint a wishlist button's icon/label/active state
function setWishlistBtnState(btn, isActive) {
  const icon = btn.querySelector("i");
  const label = btn.querySelector(".wishlist-btn-label");
  if (isActive) {
    btn.classList.add("in-wishlist");
    if (icon) { icon.classList.remove("fa-regular"); icon.classList.add("fa-solid"); }
    if (label) label.textContent = "In Wishlist";
  } else {
    btn.classList.remove("in-wishlist");
    if (icon) { icon.classList.remove("fa-solid"); icon.classList.add("fa-regular"); }
    if (label) label.textContent = "Add to Wishlist";
  }
}

// Re-paint every wishlist button on the page from the latest cachedWishlistData
// (call this after loaduserdata() refreshes it — already hooked in script.js)
function syncWishlistButtons() {
  if (typeof cachedWishlistData === "undefined") return;
  document.querySelectorAll(".card-action-wishlist[data-id]").forEach(btn => {
    setWishlistBtnState(btn, !!cachedWishlistData[btn.dataset.id]);
  });
}

function toggleQuickWishlist(productId, event, btnEl) {
  if (event) { event.preventDefault(); event.stopPropagation(); }

  // Wishlist requires a logged-in user (userId comes from firebase auth in script.js)
  if (typeof userId === "undefined" || userId === "Null") {
    if (typeof goToSignIn === "function") goToSignIn();
    else window.location.href = "auth.html";
    return;
  }

  const wasInWishlist = !!(typeof cachedWishlistData !== "undefined" && cachedWishlistData[productId]);
  const endpoint = wasInWishlist
    ? "https://shoppystorenp.com/myapp/wishlist-remove"
    : "https://shoppystorenp.com/myapp/wishlist-add";

  // Optimistic UI
  if (btnEl) setWishlistBtnState(btnEl, !wasInWishlist);
  if (typeof cachedWishlistData !== "undefined") {
    if (wasInWishlist) delete cachedWishlistData[productId];
    else cachedWishlistData[productId] = Date.now();
  }

  fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, productId })
  })
    .then(res => res.json())
    .then(() => {
      if (typeof loaduserdata === "function") loaduserdata();
      if (!wasInWishlist) {
        if (btnEl) flyHeartToWishlistIcon(btnEl);
        showWishlistToast("Added to wishlist");
      } else {
        showWishlistToast("Removed from wishlist");
      }
    })
    .catch(err => {
      console.error("Wishlist update failed", err);
      // Roll back the optimistic change if the request failed
      if (btnEl) setWishlistBtnState(btnEl, wasInWishlist);
      if (typeof cachedWishlistData !== "undefined") {
        if (wasInWishlist) cachedWishlistData[productId] = Date.now();
        else delete cachedWishlistData[productId];
      }
    });
}

function showWishlistToast(message) {
  let toast = document.getElementById("quickAddToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "quickAddToast";
    toast.className = "quick-add-toast";
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<i class="fa-solid fa-heart"></i> ${message}`;
  toast.classList.add("show");
  clearTimeout(window._quickAddToastTimer);
  window._quickAddToastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
}

// Header target for the flying heart: desktop profile icon, or the mobile
// bottom-nav account tab if that's what's actually visible
function getWishlistFlyTarget() {
  const desktop = document.querySelector(".profile-icon");
  if (desktop && desktop.offsetParent !== null) return desktop;
  const mobile = document.getElementById("nav-account");
  if (mobile && mobile.offsetParent !== null) return mobile;
  return null;
}

function flyHeartToWishlistIcon(originEl) {
  const target = getWishlistFlyTarget();
  if (!target) return;

  const startRect = originEl.getBoundingClientRect();
  const endRect = target.getBoundingClientRect();

  const heart = document.createElement("i");
  heart.className = "fa-solid fa-heart wishlist-fly-heart";
  heart.style.left = `${startRect.left + startRect.width / 2}px`;
  heart.style.top = `${startRect.top + startRect.height / 2}px`;
  document.body.appendChild(heart);

  const dx = (endRect.left + endRect.width / 2) - (startRect.left + startRect.width / 2);
  const dy = (endRect.top + endRect.height / 2) - (startRect.top + startRect.height / 2);
  heart.style.setProperty("--fly-x", `${dx}px`);
  heart.style.setProperty("--fly-y", `${dy}px`);

  requestAnimationFrame(() => heart.classList.add("fly"));

  const cleanup = () => {
    heart.remove();
    target.classList.add("wishlist-target-pulse");
    setTimeout(() => target.classList.remove("wishlist-target-pulse"), 400);
  };
  heart.addEventListener("animationend", cleanup);
  setTimeout(cleanup, 1200); // safety net if animationend doesn't fire
}

function updateScrollButtons(container, leftBtn, rightBtn) {
  const scrollLeft = container.scrollLeft;
  const scrollWidth = container.scrollWidth;
  const clientWidth = container.clientWidth;

  if (scrollLeft <= 0) {
    leftBtn.style.display = "none";
  } else {
    leftBtn.style.display = "block";
  }

  if (scrollLeft + clientWidth >= scrollWidth - 5) {
    rightBtn.style.display = "none";
  } else {
    rightBtn.style.display = "block";
  }
}

function goToPageWithParams(page, params = {}) {
  // Save state
  sessionStorage.setItem("scrollPos", window.scrollY);
  
  // Save new banner + products
  sessionStorage.setItem("premiumHeroHTML", document.querySelector(".premium-hero-section")?.innerHTML || "");
  sessionStorage.setItem("gameKeysHTML", document.querySelector(".product-game-keys")?.innerHTML || "");
  sessionStorage.setItem("randomKeysHTML", document.querySelector(".product-random-keys")?.innerHTML || "");
  sessionStorage.setItem("topupHTML", document.querySelector(".product-topup")?.innerHTML || "");
  sessionStorage.setItem("bestSellersHTML", document.querySelector(".product-best-sellings")?.innerHTML || "");
  sessionStorage.setItem("recommendHTML", document.querySelector(".product-recommend")?.innerHTML || "");

  const url = new URL(page, window.location.origin);

  if (window.location.href === url.toString()) {
    window.location.reload(); 
  } else {
    window.location.href = url.toString();
  }
}

function rebindCardClicks(selector) {
  const container = document.querySelector(selector);
  if (!container) return;

  container.querySelectorAll(".card").forEach(card => {
    const id = card.dataset.id;
    if (id) {
      card.addEventListener("click", (e) => {
        e.preventDefault(); // <-- This forces the browser to wait for the save state to finish!
        goToPageWithParams(`product/page/${id}`);
      });
    }
  });
}

function bindScrollArrowEvents() {
  document.querySelectorAll(".scroll-arrow").forEach(btn => {
    btn.addEventListener("click", () => {
      const targetClass = btn.dataset.target;
      const container = document.querySelector(`.${targetClass}`);
      if (!container) return;

      const cards = Array.from(container.querySelectorAll(".card"));
      const containerScrollLeft = container.scrollLeft;

      const direction = btn.classList.contains("left") ? -1 : 1;
      let targetCard;

      if (direction > 0) {
        targetCard = cards.find(card => card.offsetLeft > containerScrollLeft + 10);
      } else {
        const reversed = [...cards].reverse();
        targetCard = reversed.find(card => card.offsetLeft + card.offsetWidth < containerScrollLeft - 10);
      }

      if (targetCard) {
        container.scrollTo({
          left: targetCard.offsetLeft,
          behavior: "smooth"
        });
      }
    });
  });
}
// ==========================================
// 🚀 ADVANCED HOME SEARCH LOGIC
// ==========================================

const input = document.getElementById("homeSearchInput");
const suggestionsBox = document.getElementById("homeSearchSuggestions");
const searchBtn = document.getElementById("homeSearchBtn");
let debounceTimer;

// 1. Load Local History
function getLocalHistory() {
  const history = localStorage.getItem("my_search_history");
  return history ? JSON.parse(history) : [];
}

function addToLocalHistory(term) {
  let history = getLocalHistory();
  // Remove duplicates and keep only last 10
  history = history.filter(h => h !== term);
  history.unshift(term);
  if (history.length > 10) history.pop();
  localStorage.setItem("my_search_history", JSON.stringify(history));
}

// 2. Intelligent Input Handler
input.addEventListener("input", (e) => {
  const query = e.target.value.trim();
  
  clearTimeout(debounceTimer);

  if (query.length < 1) {
    showHistorySuggestions(); // Show history if empty
    return;
  }

  // Debounce: Wait 300ms before hitting server
  debounceTimer = setTimeout(async () => {
    try {
      const res = await fetch("https://shoppystorenp.com/myapp/search-suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query })
      });
      
      const data = await res.json();
      if (data.success && data.suggestions.length > 0) {
        renderSuggestions(data.suggestions, query);
      } else {
        suggestionsBox.style.display = "none";
      }
    } catch (err) {
      console.error("Suggestion fetch failed", err);
    }
  }, 300);
});

// 3. Show History when clicking/focusing input
input.addEventListener("focus", () => {
  if (input.value.trim() === "") {
    showHistorySuggestions();
  }
});

// 4. Render Functions
function showHistorySuggestions() {
  const history = getLocalHistory();
  if (history.length === 0) {
    suggestionsBox.style.display = "none";
    return;
  }
  // Format history items to match suggestion structure
  const suggestions = history.map(term => ({ term, type: "history" }));
  renderSuggestions(suggestions, "");
}

function renderSuggestions(list, inputQuery) {
  if (!list.length) {
    suggestionsBox.style.display = "none";
    return;
  }

  const html = list.map((item) => {
    // Icon Logic (Material Icons)
    let iconName = "search"; 
    let label = "";

    if (item.type === "trending") {
      iconName = "whatshot";       
      label = "Popular";
    } else if (item.type === "smart_group") {
      iconName = "auto_awesome";   
    } else if (item.type === "history") {
      iconName = "history";        
    } else if (item.type === "product") {
       iconName = "sports_esports"; 
    }

    // Bold the matching part safely
    const safeQuery = inputQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${safeQuery})`, "gi");
    const highlightedText = item.term.replace(regex, "<b>$1</b>");

    // Note: We use the same CSS classes as your search page for consistency
    return `
      <div class="suggest-item" data-term="${item.term.replace(/"/g, '&quot;')}" tabindex="0">
        <span class="material-icons suggest-icon" style="font-size: 20px; vertical-align: middle; margin-right: 12px;">${iconName}</span>
        <span class="suggest-text">${highlightedText.replaceAll('"', "")}</span>
        ${label ? `<span class="suggest-right" style="margin-left:auto; font-size:11px; color:#666; background:#111; padding:2px 6px; border-radius:4px;">${label}</span>` : ""}
      </div>
    `;
  }).join("");

  suggestionsBox.innerHTML = html;
  suggestionsBox.style.display = "block";

  // ✅ Add Click Events using 'mousedown' to prevent blur issues
  const items = suggestionsBox.querySelectorAll(".suggest-item");
  items.forEach(el => {
    el.addEventListener("mousedown", (e) => {
      e.preventDefault(); // Stop input blur
      const term = el.getAttribute("data-term");
      selectSuggestion(term);
    });
  });
}

function selectSuggestion(term) {
  if (!term) return;
  const cleanTerm = term.replaceAll('"', "");
  input.value = cleanTerm;
  suggestionsBox.style.display = "none";
  addToLocalHistory(cleanTerm);
  goToPageWithParams(`search.html?search=${encodeURIComponent(cleanTerm)}`);
}

// 5. Keyboard Navigation (Arrow Keys)
input.addEventListener("keydown", (e) => {
  const items = suggestionsBox.querySelectorAll(".suggest-item");
  let activeIndex = Array.from(items).findIndex(el => el.classList.contains("selected"));

  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (activeIndex < items.length - 1) activeIndex++;
    else activeIndex = 0;
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (activeIndex > 0) activeIndex--;
    else activeIndex = items.length - 1;
  } else if (e.key === "Enter") {
    // If a suggestion is highlighted, select it
    if (activeIndex > -1) {
      e.preventDefault();
      selectSuggestion(items[activeIndex].getAttribute("data-term"));
    } else {
      // Otherwise search for what is typed
      const term = input.value.trim();
      if (term) selectSuggestion(term);
    }
    return;
  } else {
    return;
  }

  // Update selection UI
  items.forEach((item, index) => {
    if (index === activeIndex) {
      item.classList.add("selected");
      item.style.backgroundColor = "#2a2a2a"; // Visual feedback
      input.value = item.getAttribute("data-term"); // Preview in input
    } else {
      item.classList.remove("selected");
      item.style.backgroundColor = "";
    }
  });
});

// Search Button Click
searchBtn.addEventListener("click", () => {
  const query = input.value.trim();
  if (query.length > 0) {
    selectSuggestion(query);
  }
});

// Hide suggestions when clicking outside (Blur handling)
document.addEventListener("click", (e) => {
  if (!e.target.closest(".home-search-container") && e.target !== input) {
    suggestionsBox.style.display = "none";
  }
});

// 1. Generate Desktop Mega Menu HTML based on data
function generateDesktopMenu() {
    const container = document.getElementById('dynamicDesktopNav');
    if (!container) return;

    let htmlOutput = '';

    megaMenuData.forEach(cat => {
        // Build Columns (Left Side)
        let columnsHtml = '';
        cat.columns.forEach(col => {
            let linksHtml = col.links.map(link => `<a onclick="goToPageWithParams('${link.url}')">${link.text}</a>`).join('');
            columnsHtml += `
                <div class="g2a-column">
                    <h4>${col.heading}</h4>
                    ${linksHtml}
                </div>
            `;
        });

        // Build Featured Banners (Right Side)
        let featuredHtml = '';
        if(cat.featured && cat.featured.length > 0) {
             featuredHtml = '<div class="g2a-featured-area">';
             cat.featured.forEach(item => {
                 featuredHtml += `
                    <div class="featured-card" onclick="goToPageWithParams('${item.url}')">
                        <img src="${item.image}" alt="${item.title}">
                        <div class="featured-card-overlay">
                            <h5>${item.title}</h5>
                            <span>${item.tag}</span>
                        </div>
                    </div>
                 `;
             });
             featuredHtml += '</div>';
        }


        // Assemble the main nav item
        htmlOutput += `
            <div class="nav-item-dynamic">
                <a href="javascript:void(0)" class="dropdown-trigger">
                    <i class="fa-solid ${cat.icon}"></i> ${cat.triggerText} <i class="fa-solid fa-chevron-down" style="font-size:10px; margin-left:4px;"></i>
                </a>
                <div class="g2a-mega-dropdown">
                    <div class="g2a-links-area">
                        ${columnsHtml}
                    </div>
                    ${featuredHtml}
                </div>
            </div>
        `;
    });

    container.innerHTML = htmlOutput;
}

// 2. Generate Mobile Accordion HTML based on the SAME data
function generateMobileMenu() {
    const container = document.getElementById('dynamicMobileNav');
    if (!container) return;

    let htmlOutput = '';

    megaMenuData.forEach(cat => {
        
        // Level 2: Sub-Groups (e.g., "Platforms", "Trending Genres")
        let subGroupsHtml = '';
        
        if (cat.columns && cat.columns.length > 0) {
            cat.columns.forEach(col => {
                // Level 3: Links (e.g., "Steam Keys", "Xbox Live")
                let linksHtml = col.links.map(link => `
                    <a onclick="goToPageWithParams('${link.url}'); toggleMobileMenu()">
                        ${link.text}
                    </a>
                `).join('');

                // Only create a sub-dropdown if there are links
                if (linksHtml) {
                    subGroupsHtml += `
                        <div class="mobile-dropdown-wrapper">
                            <div class="mobile-drop-header" onclick="toggleMobileSub(event, this)">
                                <span>${col.heading}</span>
                                <i class="fa-solid fa-chevron-right arrow"></i>
                            </div>
                            <div class="mobile-sub-menu">
                                ${linksHtml}
                            </div>
                        </div>
                    `;
                }
            });
        }

        // Level 1: Main Category (e.g., "Video Games")
        htmlOutput += `
            <div class="mobile-dropdown-wrapper main-cat-wrapper">
                <div class="mobile-drop-header" onclick="toggleMobileSub(event, this)">
                    <span style="display:flex; align-items:center; gap:10px;">
                        <i class="fa-solid ${cat.icon}"></i> ${cat.triggerText}
                    </span>
                    <i class="fa-solid fa-chevron-right arrow"></i>
                </div>
                <div class="mobile-sub-menu">
                     ${subGroupsHtml}
                </div>
            </div>
        `;
    });

    // Add Static Links at the bottom
    htmlOutput += `
        <a class="static-mobile-link" onclick="goToPageWithParams('chat.html'); toggleMobileMenu()">
            <i class="fa-solid fa-headset"></i> Support Chat
        </a>
        <a class="static-mobile-link" href="https://shoppystorenp.com/how-to-buy.html" target="_blank">
            <i class="fa-solid fa-circle-question"></i> How to Buy
        </a>
        <a class="static-mobile-link" href="https://shoppystorenp.com/Redeempage.html" target="_blank">
            <i class="fa-solid fa-card"></i> Redeem Gift Card
        </a>
    `;

    container.innerHTML = htmlOutput;
}

   let megaMenuData = [];
// Run the generators when the DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    fetch('https://shoppystorenp.com/route/get-megaMenuData')
        .then(response => {
            if (!response.ok) throw new Error('Network response was not ok');
            return response.json();
        })
        .then(data => {
            // 1. Assign data to the global variable
            megaMenuData = data;
            
            // 2. Generate the menus now that data exists
            generateDesktopMenu();
            generateMobileMenu();
        })
        .catch(error => console.error('Error fetching menu data:', error));
});

// Keep your existing toggleMobileSub function from previous response
function toggleMobileSub(event, headerElement) {
    // Prevent event bubbling if clicking nested items
    event.stopPropagation();

    const wrapper = headerElement.parentElement;
    
    // Check if it's already open
    const isOpen = wrapper.classList.contains('active');

    // 1. Close all siblings at the same level (Optional - makes it cleaner like G2A)
    const parent = wrapper.parentElement;
    const siblings = parent.querySelectorAll(':scope > .mobile-dropdown-wrapper');
    siblings.forEach(sib => {
        sib.classList.remove('active');
    });

    // 2. Toggle the clicked one
    if (!isOpen) {
        wrapper.classList.add('active');
    } else {
        wrapper.classList.remove('active');
    }
}

// ==========================================
// 🚀 100% JSON-DRIVEN HERO ENGINE (With Hover Effects)
// ==========================================

// 2. The Engine: Text & Buttons (Auto-adds cta-button class for hover!)
function buildContentBlocks(blocks) {
  return blocks.map(block => {
    let baseClass = block.type === 'button' ? 'class="cta-button"' : '';
 
    switch (block.type) {
 
      case 'heading':
        return `<h1 style="${block.style || ''}">${block.text}</h1>`;
 
      case 'text':
        return `<p style="${block.style || ''}">${block.text}</p>`;
 
      case 'badge':
        return `<div style="${block.style || ''}">${block.text}</div>`;
 
      case 'button':
        return `<a onclick="goToPageWithParams('${block.link}')" ${baseClass} style="${block.style || ''};cursor:pointer;display:inline-block;">${block.text}</a>`;
 
      case 'countdown': {
        // ── Visibility gate ──────────────────────────────────────
        // If visible is explicitly false, render nothing
        if (block.visible === false) return '';
 
        const endMs   = new Date(block.endTime).getTime();
        const nowMs   = Date.now();
        const total   = Math.max(0, Math.floor((endMs - nowMs) / 1000));
        const pad     = n => String(n).padStart(2, '0');
        const h       = Math.floor(total / 3600);
        const m       = Math.floor((total % 3600) / 60);
        const s       = total % 60;
        const label   = block.label || 'Ends in';
 
        // data-endtime attr is the key — startAllCountdownTickers()
        // reads it after the DOM is fully written
        return `
          <div class="flash-countdown-wrap">
            <span class="cd-label">${label}</span>
            <div class="flash-cd-block">
              <span class="cd-num flash-cd-h">${pad(h)}</span>
              <span class="cd-unit">HRS</span>
            </div>
            <span class="flash-cd-sep">:</span>
            <div class="flash-cd-block">
              <span class="cd-num flash-cd-m">${pad(m)}</span>
              <span class="cd-unit">MIN</span>
            </div>
            <span class="flash-cd-sep">:</span>
            <div class="flash-cd-block">
              <span class="cd-num flash-cd-sec" data-endtime="${block.endTime}">${pad(s)}</span>
              <span class="cd-unit">SEC</span>
            </div>
          </div>
        `;
      }
 
      default:
        return '';
    }
  }).join('');
}

// 3. The Engine: Visual Widgets (Auto-adds hover effect classes!)
function buildVisualWidget(widget) {
  if (!widget) return '';
  const d = widget.data;
  
  switch (widget.type) {
    case '3d-cards':
      return `
        <div class="hero-image-wrapper" style="position:relative; width:100%; height:180px; perspective:1000px; cursor:pointer;">
          <div class="card-mockup card-back" style="position:absolute; right:10%; bottom:0; width:180px; height:110px; border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:2.5rem; color:#fff; opacity:0.8; transform:rotate(15deg) translateZ(-50px); background:${d.backBg}; box-shadow:0 15px 35px rgba(0,0,0,0.6);"><i class="fa-brands ${d.backIcon}"></i></div>
          <div class="card-mockup card-front" style="position:absolute; left:10%; top:0; width:180px; height:110px; border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:2.5rem; color:#fff; transform:rotate(5deg) translateZ(20px); backdrop-filter:blur(5px); background:${d.frontBg}; box-shadow:0 15px 35px rgba(0,0,0,0.6); border:1px solid rgba(255,255,255,0.2);"><i class="fa-brands ${d.frontIcon}"></i></div>
        </div>
      `;
    case 'compare-cards':
      return `
        <div class="compare-layout" style="display:flex; justify-content:space-between; align-items:center; width:100%; cursor:pointer;">
          <div class="compare-card" style="width:45%; background:rgba(255,255,255,0.05); padding:10px; border-radius:12px; text-align:center;"><img src="${d.leftImg}" style="width:100%; border-radius:6px; margin-bottom:8px;"><h6 style="color:#fff; margin:0 0 4px; font-size:0.8rem;">${d.leftTitle}</h6><span style="color:#4a90e2; font-weight:bold;">${d.leftPrice}</span></div>
          <div style="font-weight:bold; color:#fff; font-style:italic; opacity:0.5;">VS</div>
          <div class="compare-card" style="width:45%; background:rgba(255,255,255,0.05); padding:10px; border-radius:12px; text-align:center; border:1px solid rgba(255,145,0,0.5); box-shadow:0 0 15px rgba(255,145,0,0.15);"><img src="${d.rightImg}" style="width:100%; border-radius:6px; margin-bottom:8px;"><h6 style="color:#fff; margin:0 0 4px; font-size:0.8rem;">${d.rightTitle}</h6><span style="color:#4a90e2; font-weight:bold;">${d.rightPrice}</span></div>
        </div>
      `;
    case 'box-art':
      // The box-art-img class triggers the Cyberpunk 3D tilt hover!
      return `<img src="${d.url}" class="box-art-img" style="max-height: 240px; border-radius: 12px; transform: perspective(800px) rotateY(-15deg); box-shadow: 0 10px 40px ${d.glowColor}66, 0 0 100px ${d.glowColor}33; cursor:pointer;">`;
    case 'single-image':
      return `<img src="${d.url}" class="floating-anim" style="${d.style || ''}">`;
    case 'badge-grid':
      const badgesHTML = d.map(b => `
        <div class="min-badge" style="padding: 15px; background: rgba(255,255,255,0.05); border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; border: 1px solid rgba(255,255,255,0.1); cursor:pointer;">
          <i class="fa-solid ${b.icon}" style="font-size: 1.5rem; color: #4a90e2; margin-bottom: 8px;"></i>
          <span style="font-size: 0.8rem; color: #ccc; font-weight: bold;">${b.text}</span>
        </div>
      `).join('');
      return `<div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; width: 100%; padding: 0 20px;">${badgesHTML}</div>`;
      case 'flash-mesh': {
  const cards = (d.products || []).slice(0, 6).map(prod => `
    <div class="flash-mesh-card" onclick="goToPageWithParams('${prod.link}')">
      <img src="${prod.img}" alt="deal" loading="lazy">
      ${prod.hot      ? `<span class="mesh-hot">HOT</span>`                : ''}
      ${prod.discount ? `<span class="mesh-discount">${prod.discount}</span>` : ''}
      <span class="mesh-price">${prod.price}</span>
    </div>
  `).join('');
 
  return `<div class="flash-mesh-grid">${cards}</div>`;
}
    default:
      return '';
  }
}

// 4. State Variables
let currentHeroIndex = 0;
let heroAutoPlayTimer;
let slideOverflowTimeout; // Tracks the overflow toggle
const heroWrapper = document.getElementById("heroBannerContent");
const heroDotsContainer = document.getElementById("heroBannerDots");

// 4. Slide Rendering & Animation Logic (Stable Track Method)
function renderHeroSlide(index) {
  const heroWrapper = document.getElementById("heroBannerContent");
  if (!heroWrapper || mockApiData.length === 0) return;
 
  const bannerContainer = document.querySelector('.main-glass-banner');
  if (bannerContainer) bannerContainer.style.overflow = 'hidden';
 
  heroWrapper.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';
  heroWrapper.style.transform  = `translateX(-${index * 100}%)`;
 
  updateHeroDots(index);
 
  clearTimeout(slideOverflowTimeout);
  slideOverflowTimeout = setTimeout(() => {
    if (bannerContainer) bannerContainer.style.overflow = 'visible';
  }, 500);
}

// 5. Controls & AutoPlay
function nextHeroSlide() {
  currentHeroIndex = (currentHeroIndex + 1) % mockApiData.length;
  renderHeroSlide(currentHeroIndex);
}
function prevHeroSlide() {
  currentHeroIndex = (currentHeroIndex - 1 + mockApiData.length) % mockApiData.length;
  renderHeroSlide(currentHeroIndex);
}
function jumpToHeroSlide(index) {
  if (index === currentHeroIndex) return;
  currentHeroIndex = index;
  renderHeroSlide(currentHeroIndex);
}

function setupHeroDots() {
  if (!heroDotsContainer) return;
  heroDotsContainer.innerHTML = mockApiData.map((_, i) => 
    `<span class="dot ${i === 0 ? 'active' : ''}" onclick="jumpToHeroSlide(${i}); pauseHeroBanner(); startHeroBanner();"></span>`
  ).join('');
}
function updateHeroDots(index) {
  if (!heroDotsContainer) return;
  heroDotsContainer.querySelectorAll('.dot').forEach((dot, i) => dot.classList.toggle('active', i === index));
}
function startHeroBanner() {
  pauseHeroBanner(); 
  heroAutoPlayTimer = setInterval(nextHeroSlide, 2800); 
}
function pauseHeroBanner() {
  clearInterval(heroAutoPlayTimer);
}

// 6. Initialize & Mobile Swipe Support
let mockApiData = []; // Start empty

document.addEventListener("DOMContentLoaded", async () => {
  try {
    // 🚀 FETCH DATA FROM YOUR BACKEND
    const response = await fetch('https://shoppystorenp.com/route/home-hero-banners');
    const result = await response.json();
    
    if (result.success && result.data.length > 0) {
      mockApiData = result.data.filter(slide => slide.visible === true);
    } else {
      console.warn("No banners returned from API");
      return; 
    }
  } catch (error) {
    console.error("Error fetching banners:", error);
    return;
  }

  const bannerContainer = document.querySelector('.main-glass-banner');
  const heroContentObj = document.getElementById("heroBannerContent");

  if (heroContentObj && mockApiData.length > 0) {
    setupHeroDots();
    
    // 🚀 FIX: Render ALL slides into the DOM at once! No more disappearing cards!
    heroContentObj.className = 'hero-inner-wrapper';
heroContentObj.innerHTML = mockApiData.map(data => {
 
  // Build theme CSS custom properties string if theme exists
  let themeVars = '';
  if (data.theme) {
    const t = data.theme;
    const map = {
      '--fs-bg':               t.bg,
      '--fs-accent':           t.accent,
      '--fs-accent2':          t.accent2,
      '--fs-glow':             t.glow,
      '--fs-stripe-angle':     t.stripeAngle,
      '--fs-stripe-color':     t.stripeColor,
      '--fs-title-color':      t.titleColor,
      '--fs-title-shadow':     t.titleShadow,
      '--fs-text-color':       t.textColor,
      '--fs-font-heading':     t.fontHeading,
      '--fs-title-size':       t.titleSize,
      '--fs-btn-bg':           t.btnBg,
      '--fs-btn-color':        t.btnColor,
      '--fs-btn-radius':       t.btnRadius,
      '--fs-btn-border':       t.btnBorder,
      '--fs-btn-shadow':       t.btnShadow,
      '--fs-cd-bg':            t.cdBg,
      '--fs-cd-border':        t.cdBorder,
      '--fs-cd-unit-color':    t.cdUnitColor,
      '--fs-cd-sep-color':     t.cdSepColor,
      '--fs-card-bg':          t.cardBg,
      '--fs-card-border':      t.cardBorder,
      '--fs-card-glow':        t.cardGlow,
      '--fs-price-bg':         t.priceBg,
      '--fs-price-color':      t.priceColor,
      '--fs-price-radius':     t.priceRadius,
      '--fs-hot-bg':           t.hotBg,
      '--fs-hot-color':        t.hotColor,
      '--fs-hot-radius':       t.hotRadius,
      '--fs-discount-bg':      t.discountBg,
      '--fs-discount-color':   t.discountColor,
      '--fs-discount-radius':  t.discountRadius,
    };
    themeVars = Object.entries(map)
      .filter(([, v]) => v != null && v !== '')
      .map(([k, v]) => `${k}:${v}`)
      .join(';');
  }
 
  const styleAttr = themeVars ? ` style="${themeVars}"` : '';
 
  return `
    <div class="hero-slide-item ${data.layoutType}"${styleAttr}>
      <div class="dyn-content-area">${buildContentBlocks(data.contentBlocks)}</div>
      <div class="dyn-visual-area">${buildVisualWidget(data.visualWidget)}</div>
      ${data.layoutType === 'layout-flash-sale' ? '<div class="fs-bottom-bar"></div>' : ''}
    </div>
  `;
}).join('');

startAllCountdownTickers();
    
    startHeroBanner();

    // 🚀 FIX: Added your Mobile Swipe Logic back in!
    let touchStartX = 0;
    let touchEndX = 0;

    if (bannerContainer) {
      bannerContainer.addEventListener('touchstart', e => {
        touchStartX = e.changedTouches[0].screenX;
      }, {passive: true});

      bannerContainer.addEventListener('touchend', e => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
      }, {passive: true});
    }

    function handleSwipe() {
      const swipeThreshold = 50; 
      if (touchStartX - touchEndX > swipeThreshold) {
        nextHeroSlide(); // Swiped Left
        startHeroBanner(); 
      }
      if (touchEndX - touchStartX > swipeThreshold) {
        prevHeroSlide(); // Swiped Right
        startHeroBanner(); 
      }
    }
  }
});

function startAllCountdownTickers() {
  document.querySelectorAll('.flash-cd-sec[data-endtime]').forEach(el => {
    const endMs = new Date(el.dataset.endtime).getTime();
 
    function tick() {
      const rem = Math.max(0, Math.floor((endMs - Date.now()) / 1000));
      const h = Math.floor(rem / 3600);
      const m = Math.floor((rem % 3600) / 60);
      const s = rem % 60;
      const pad = n => String(n).padStart(2, '0');
 
      const hEl = el.closest('.flash-countdown-wrap')?.querySelector('.flash-cd-h');
      const mEl = el.closest('.flash-countdown-wrap')?.querySelector('.flash-cd-m');
      if (hEl) hEl.textContent = pad(h);
      if (mEl) mEl.textContent = pad(m);
      el.textContent = pad(s);
 
      if (rem > 0) setTimeout(tick, 1000);
    }
    tick(); // run immediately, then every 1s via setTimeout chain
  });
}

// ==========================================
// 📱 MOBILE BANNER MERGER (Single Swiping Row)
// ==========================================
function mergeBannersOnMobile() {
  const sideBannersBox = document.querySelector('.side-glass-banners');
  const promoGridBox = document.querySelector('.promo-glass-grid');
  const sideCards = document.querySelectorAll('.side-glass-card');
  
  if (!sideBannersBox || !promoGridBox || sideCards.length === 0) return;

  if (window.innerWidth <= 768) {
    // MOBILE: Move side cards into the promo grid (at the front)
    Array.from(sideCards).reverse().forEach(card => {
      promoGridBox.prepend(card);
    });
  } else {
    // DESKTOP: Move them back to the Hero section
    sideCards.forEach(card => {
      sideBannersBox.appendChild(card);
    });
  }
}

// Run when the page loads, and run again if the screen is resized
window.addEventListener('DOMContentLoaded', mergeBannersOnMobile);
window.addEventListener('resize', mergeBannersOnMobile);

// Global flag to track if the cart has already been loaded this session
let currentCart = [];
let isCartFetched = false;

// Fetch the cart array silently on background
async function loadInitialCartData() {
  try {
    const user = firebase.auth().currentUser;
    if (!user) return;
    
    const idToken = await user.getIdToken();
    const response = await fetch(`https://shoppystorenp.com/myapp/get-cart`, {
      headers: { 'Authorization': `Bearer ${idToken}` }
    });
    
    const data = await response.json();
    
    if (data.success) {
      currentCart = data.cart || [];
      
      // Calculate actual total items (summing quantities)
      const totalItems = currentCart.reduce((sum, item) => sum + item.quantity, 0);
      
      const badge = document.getElementById("cartCountBadge");
      const headerBadge = document.getElementById("cartHeaderCount");
      
      if (badge) badge.innerText = totalItems;
      if (headerBadge) headerBadge.innerText = totalItems;
    }
  } catch (e) {
    console.error("Failed to preload cart data:", e);
  }
}

// Toggle Sidebar
function toggleCartSidebar() {
  const sidebar = document.getElementById('cartSidebar');
  const overlay = document.getElementById('cartSidebarOverlay');
  
  if (sidebar.classList.contains('active')) {
    sidebar.classList.remove('active');
    overlay.classList.remove('active');
  } else {
    sidebar.classList.add('active');
    overlay.classList.add('active');
    
    // ONLY fetch if we haven't loaded the cart yet
    if (!isCartFetched) {
      fetchAndRenderSidebarCart();
    }
  }
}

async function fetchAndRenderSidebarCart() {
  const container = document.getElementById("cartSidebarItems");
  
  const user = firebase.auth().currentUser;
  if (!user) {
    container.innerHTML = `
      <div style="text-align:center; padding:40px 20px; color:#888;">
        <i class="fa-solid fa-user-lock" style="font-size:3rem; margin-bottom:15px; opacity:0.5;"></i>
        <p>Please sign in to view your cart.</p>
      </div>`;
    updateSidebarTotals(0, 0, 0);
    return; 
  }

  // If the pre-loader found items, render them (which fetches images/prices)
  if (currentCart && currentCart.length > 0) {
    container.innerHTML = '<div class="cart-loading" style="text-align:center; padding:20px; color:#888;">Loading product details...</div>';
    
    // Safety check: if rendering fails, don't lock the cache
    try {
      await renderSidebarProducts(currentCart); 
      isCartFetched = true; 
    } catch (e) {
      console.error("Error rendering cart:", e);
      container.innerHTML = '<div style="color:#ff4d4d; text-align:center;">Failed to load product details.</div>';
    }
    
  } else {
    // If the cart is empty (or failed to load initially)
    container.innerHTML = `
      <div style="text-align:center; padding:40px 20px; color:#888;">
        <i class="fa-solid fa-cart-arrow-down" style="font-size:3rem; margin-bottom:15px; opacity:0.5;"></i>
        <p>Your cart is empty!</p>
      </div>`;
    updateSidebarTotals(0, 0, 0);
    isCartFetched = true; 
  }
}

async function renderSidebarProducts(cartItems) {
  const container = document.getElementById("cartSidebarItems");
  container.innerHTML = ""; 
  
  let subTotal = 0;
  let totalDiscount = 0;
  let hasOutOfStock = false;
  let totalItems = 0;

  for (let i = 0; i < cartItems.length; i++) {
    let item = cartItems[i];
    
    try {
      const response = await fetch(`https://shoppystorenp.com/myapp/product/${item.productId}`);
      const productData = await response.json();

      if (!productData) continue;
      
      const isOutOfStock = productData.inStock === false;
      if (isOutOfStock) hasOutOfStock = true;

      // Price calculation
      const regularPrice = parseFloat(productData.price || "0");
      const salePrice = parseFloat(productData.salePrice || "0");
      const isSale = salePrice > 0 && salePrice < regularPrice;
      
      const displayPrice = isSale ? salePrice : regularPrice;
      const itemSubtotal = regularPrice * item.quantity;
      const itemFinalTotal = displayPrice * item.quantity;

      item.localDisplayPrice = displayPrice;
      item.localRegularPrice = regularPrice;
      item.isOutOfStock = isOutOfStock;
      
      // Only add to totals if the item is in stock
      if (!isOutOfStock) {
        subTotal += itemSubtotal;
        totalDiscount += (itemSubtotal - itemFinalTotal);
        totalItems += item.quantity;
      }

      // Formatting Meta (Edition, Topup Info, Platform)
      let metaText = productData.editionName || "Digital Code";
      let topupHtml = ''; // New variable to hold the UI pills
      
      if (item.topupDetails) {
        try {
          let details = typeof item.topupDetails === 'string' ? JSON.parse(item.topupDetails) : item.topupDetails;
          
          if (Array.isArray(details) && details.length >= 3) {
            const packName = details[1]; 
            const firstIdLabel = details[2][0]; 
            const firstIdValue = details[2][1]; 
            
            topupHtml += `<div class="topup-details-container">`;
            topupHtml += `<div class="topup-detail-pill"><i class="fa-solid fa-gem"></i> ${packName}</div>`;
            topupHtml += `<div class="topup-detail-pill"><i class="fa-regular fa-id-badge"></i> ${firstIdLabel}: <span>${firstIdValue}</span></div>`;
            
            // If there is a 4th item (like Zone ID)
            if (details[3] && Array.isArray(details[3])) {
              const secondIdLabel = details[3][0];
              const secondIdValue = details[3][1];
              topupHtml += `<div class="topup-detail-pill"><i class="fa-solid fa-fingerprint"></i> ${secondIdLabel}: <span>${secondIdValue}</span></div>`;
            }
            topupHtml += `</div>`;
          } else {
            // Fallback for unexpected formats
            topupHtml += `<div class="topup-details-container"><div class="topup-detail-pill"><i class="fa-solid fa-circle-info"></i> TopUp Details Included</div></div>`;
          }
        } catch (e) {
          console.error("Failed to parse topup details", e);
          topupHtml += `<div class="topup-details-container"><div class="topup-detail-pill"><i class="fa-solid fa-circle-info"></i> TopUp Details Included</div></div>`;
        }
      }

      let platform = productData.platform || "Global";
      let pIcon = "fa-gamepad";
      if (platform.toLowerCase().includes("steam")) pIcon = "fa-brands fa-steam";
      if (platform.toLowerCase().includes("rockstar")) pIcon = "fa-brands fa-rockstar-games";
      if (platform.toLowerCase().includes("xbox")) pIcon = "fa-brands fa-xbox";

      let bottomRowHtml = '';
      if (isOutOfStock) {
        bottomRowHtml = `
          <div class="out-of-stock-text">
            <i class="fa-solid fa-circle-exclamation"></i> Out of Stock
          </div>
        `;
      } else {
        bottomRowHtml = `
          <div class="qty-control">
            <button onclick="updateCartItemQty(${i}, -1)"><i class="fa-solid fa-minus" style="font-size:10px;"></i></button>
            <span>${item.quantity}</span>
            <button onclick="updateCartItemQty(${i}, 1)"><i class="fa-solid fa-plus" style="font-size:10px;"></i></button>
          </div>
          
          <div class="item-pricing">
            <span class="current-price">Rs. ${displayPrice}</span>
            ${isSale ? `<span class="old-price">Rs. ${regularPrice}</span>` : ''}
          </div>
        `;
      }

      const cardClass = isOutOfStock ? "cart-item-card out-of-stock" : "cart-item-card";

      // Build HTML for this item
      container.innerHTML += `
        <div class="${cardClass}" data-cart-index="${i}">
          <img src="${productData.imageLink || ''}" alt="Product" class="cart-item-img">
          
          <div class="cart-item-details">
            <h4 class="cart-item-title">${productData.gameShortName || "Unknown"}</h4>
            <p class="cart-item-meta">${metaText}</p>
            
            ${topupHtml}
            
            <div class="platform-badge">
              <i class="${pIcon}"></i> ${platform}
            </div>

            <div class="cart-item-bottom">
              ${bottomRowHtml}
            </div>
          </div>

          <button class="remove-item-btn" onclick="removeCartItem(${i})">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </div>
      `;
    } catch (err) {
      console.error("Failed to fetch product data for ID:", item.productId, err);
    }
  }

  updateSidebarTotals(totalItems, subTotal, totalDiscount);
  updateCheckoutButton(hasOutOfStock);
}

function updateSidebarTotals(count, sub, discount) {
  const finalTotal = sub - discount;
  
  // Update badges
  document.getElementById("cartCountBadge").innerText = count;
  document.getElementById("cartHeaderCount").innerText = count;
  document.getElementById("subtotalItemsCount").innerText = count;
  
  // Update prices
  document.getElementById("cartSubtotalValue").innerText = `Rs. ${sub.toLocaleString()}`;
  
  const discElement = document.getElementById("cartDiscountValue");
  if (discount > 0) {
    discElement.innerText = `- Rs. ${discount.toLocaleString()}`;
    discElement.parentElement.style.display = "flex";
  } else {
    discElement.parentElement.style.display = "none";
  }

  document.getElementById("cartFinalTotal").innerText = `Rs. ${finalTotal.toLocaleString()}`;
}

function updateCheckoutButton(hasOutOfStock) {
  const checkoutBtn = document.getElementById("cartCheckoutBtn");
  if (hasOutOfStock) {
    checkoutBtn.disabled = true;
    checkoutBtn.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Some Items Out of Stock';
  } else {
    checkoutBtn.disabled = false;
    checkoutBtn.innerHTML = '<i class="fa-solid fa-lock"></i> Proceed to Checkout';
    // Link to your checkout flow
    checkoutBtn.onclick = () => { window.location.href = "buy.html?source=cart"; }; 
  }
}

// --- GLOBAL DEBOUNCE TRACKERS ---
let qtyChangeTimers = {};
let pendingQtyChanges = {};

// --- 1. INSTANT QTY UPDATE (Optimistic + Debounced) ---
function updateCartItemQty(index, change) {
  const item = currentCart[index];
  if (!item || item.isRemoved) return;

  const newQty = item.quantity + change;
  if (newQty < 1) return; 

  const actualChange = newQty - item.quantity;
  item.quantity = newQty; 

  const cardEl = document.querySelector(`.cart-item-card[data-cart-index="${index}"]`);
  if (cardEl) {
    cardEl.querySelector('.qty-control span').innerText = item.quantity;
  }
  
  recalculateLocalTotals();

  // Use index for the debounce timer key
  const timerKey = `item_${index}`;
  if (!pendingQtyChanges[timerKey]) pendingQtyChanges[timerKey] = 0;
  pendingQtyChanges[timerKey] += actualChange; 

  clearTimeout(qtyChangeTimers[timerKey]); 
  
  qtyChangeTimers[timerKey] = setTimeout(() => {
    const finalChange = pendingQtyChanges[timerKey];
    pendingQtyChanges[timerKey] = 0; 
    
    if (finalChange !== 0) {
      // Pass topupDetails to the backend
      sendQtyUpdateToBackend(item.productId, finalChange, item.topupDetails);
    }
  }, 1000); 
}

// --- 2. INSTANT REMOVE (Optimistic) ---
function removeCartItem(index) {
  const item = currentCart[index];
  if (!item || item.isRemoved) return;

  const cardEl = document.querySelector(`.cart-item-card[data-cart-index="${index}"]`);
  if (cardEl) {
    cardEl.style.transition = "opacity 0.3s, transform 0.3s";
    cardEl.style.opacity = "0";
    cardEl.style.transform = "scale(0.95)";
    setTimeout(() => cardEl.remove(), 300);
  }

  // Soft delete locally so indexes don't shift and break other buttons
  item.isRemoved = true;
  recalculateLocalTotals();

  const activeItems = currentCart.filter(i => !i.isRemoved);
  if (activeItems.length === 0) {
    document.getElementById("cartSidebarItems").innerHTML = `
      <div style="text-align:center; padding:40px 20px; color:#888;">
        <i class="fa-solid fa-cart-arrow-down" style="font-size:3rem; margin-bottom:15px; opacity:0.5;"></i>
        <p>Your cart is empty!</p>
      </div>`;
  }

  // Pass topupDetails to the backend
  sendRemoveToBackend(item.productId, item.topupDetails);
}

// --- 3. LOCAL MATH CALCULATOR ---
function recalculateLocalTotals() {
  let subTotal = 0;
  let totalDiscount = 0;
  let totalItems = 0;
  
  currentCart.forEach(item => {
    // Exclude items marked as removed
    if (!item.isOutOfStock && !item.isRemoved) {
      const itemSubtotal = item.localRegularPrice * item.quantity;
      const itemFinalTotal = item.localDisplayPrice * item.quantity;
      
      subTotal += itemSubtotal;
      totalDiscount += (itemSubtotal - itemFinalTotal);
      totalItems += item.quantity;
    }
  });
  
  updateSidebarTotals(totalItems, subTotal, totalDiscount);
}

// --- 4. SILENT BACKEND FETCHERS ---
async function sendQtyUpdateToBackend(productId, change, topupDetails) {
  try {
    const user = firebase.auth().currentUser;
    if (!user) return;
    const idToken = await user.getIdToken(true);
    
    await fetch('https://shoppystorenp.com/myapp/update-cart-qty', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${idToken}` },
      body: JSON.stringify({ 
        productId: productId, 
        change: change,
        // Pass the stringified array so backend can match exactly
        topupDetails: topupDetails ? JSON.stringify(topupDetails) : null
      })
    });
  } catch (error) {
    console.error("Background sync failed for QTY:", error);
  }
}

async function sendRemoveToBackend(productId, topupDetails) {
  try {
    const user = firebase.auth().currentUser;
    if (!user) return;
    const idToken = await user.getIdToken(true);
    
    await fetch('https://shoppystorenp.com/myapp/remove-cart-item', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${idToken}` },
      body: JSON.stringify({ 
        productId: productId,
        // Pass the stringified array so backend can match exactly
        topupDetails: topupDetails ? JSON.stringify(topupDetails) : null
      })
    });
  } catch (error) {
    console.error("Background sync failed for Remove:", error);
  }
}