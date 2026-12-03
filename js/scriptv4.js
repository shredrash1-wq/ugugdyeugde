
let userId = "Null";
let cachedWishlistData = {};
let isWishlistLoaded = false;

// Fetch config and initialize Firebase
  fetch('https://shoppystorenp.com/myapp/firebase-config')
    .then(res => res.json())
    .then(firebaseConfig => {
      // Only initialize once
      if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
      }

      // All Firebase usage goes here, after init
      firebase.auth().onAuthStateChanged(user => {
        userId = user ? user.uid : "Null";
        loaduserdata();
        GetNotification();
      });
    })
    .catch(err => {
      console.error('Firebase initialization failed:', err);
    });


document.querySelector('.platform-scroll').scrollLeft = 30;

// --- Utility ---
function cleanQuotes(str) {
  if (typeof str !== "string") return str;
  return str.replace(/^"(.*)"$/, '$1').replace(/\\\//g, '/');
}

// --- UPDATED loaduserdata function ---
function loaduserdata() {
  fetch(`https://shoppystorenp.com/myapp/reco-userdata/${userId}`)
    .then(res => res.json())
    .then(response => {
      if (!response.success || !response.data) return;

      const { name, walletBal, alert, wishlist } = response.data;

      document.getElementById("username").textContent = name;
      document.getElementById("userTag").textContent = "@" + name;
      document.getElementById("walletbal").textContent = "NPR " + walletBal;

      if (alert) {
        updateAccountAlertBox(alert.replaceAll('"', ""));
      } else {
        document.getElementById("alertboxAcc").style.display = "none";
      }

      // 1. Save wishlist data but DO NOT process yet
      cachedWishlistData = wishlist || {};
      if (typeof syncWishlistButtons === "function") syncWishlistButtons();
      
      // 2. Update the counter UI immediately so it shows the number before opening
      const productIds = Object.keys(cachedWishlistData);
      const countEl = document.getElementById("wishlistCountText");
      if (countEl) {
        countEl.textContent = `${productIds.length} item${productIds.length !== 1 ? 's' : ''}`;
      }
    })
    .catch(error => {
      console.error("Failed to load user data:", error);
    });
}

// --- NEW WISHLIST FUNCTIONS ---

// Process raw wishlist data and fetch product details
function processWishlist(wishlistObj) {
  const productIds = Object.keys(wishlistObj);
  const countEl = document.getElementById("wishlistCountText");

  if (countEl) {
    countEl.textContent = `${productIds.length} item${productIds.length !== 1 ? 's' : ''}`;
  }

  const container = document.getElementById("wishlistItemsContainer");
  if (!container) return;

  if (productIds.length === 0) {
    container.innerHTML = `<div class="wishlist-empty"><i class="fa-solid fa-heart-crack" style="font-size: 24px; margin-bottom: 10px; display:block;"></i>Your wishlist is empty.</div>`;
    return;
  }

  // Sort IDs by timestamp (descending - newest first)
  productIds.sort((a, b) => parseInt(wishlistObj[b]) - parseInt(wishlistObj[a]));

  fetch(`https://shoppystorenp.com/myapp/reco-products?ids=${productIds.join(',')}`)
    .then(res => res.json())
    .then(res => {
      if (res.success && res.products) {
        // Pass wishlistObj as the 3rd argument
        renderWishlistUI(res.products, productIds, wishlistObj); 
      }
    })
    .catch(err => {
      console.error("Error fetching wishlist products", err);
      container.innerHTML = `<div class="wishlist-empty">Failed to load wishlist items.</div>`;
    });
}

// Build and inject the HTML for the wishlist items
// Build and inject the HTML for the wishlist items
function renderWishlistUI(products, sortedIds, wishlistObj) {
  const container = document.getElementById("wishlistItemsContainer");
  container.innerHTML = "";
  
  // Create a quick lookup map for products
  const prodMap = {};
  products.forEach(p => prodMap[p.id] = p);

  sortedIds.forEach(id => {
    const prod = prodMap[id];
    if (!prod) return; 

    // --- NEW: Format the Timestamp ---
    const timestamp = parseInt(wishlistObj[id]);
    const addedDate = new Date(timestamp).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });

    // Safely handle sale price conversions
    const hasSale = prod.salePrice && String(prod.salePrice).trim() !== "";
    const currentPrice = hasSale ? prod.salePrice : prod.price;
    const oldPriceHtml = hasSale ? `<span class="wishlist-item-old-price">Rs. ${prod.price}</span>` : '';

    const itemHtml = `
      <div class="wishlist-item" onclick="window.location.href='https://shoppystorenp.com/product/page/${prod.id}'">
          <img src="${String(prod.image).replace(/"/g, '')}" alt="${prod.name}">
          <div class="wishlist-item-details">
              <div class="wishlist-item-title">${prod.name}</div>
              
              <div style="font-size: 10px; color: #888; margin-bottom: 4px;">Added on: ${addedDate}</div>
              
              <div>
                  <span class="wishlist-item-price">Rs. ${currentPrice}</span>
                  ${oldPriceHtml}
              </div>
          </div>
          <div style="display:flex; align-items:center;">
              <button class="wishlist-remove-btn" onclick="event.stopPropagation(); removeWishlistItem('${prod.id}')" title="Remove from wishlist">
                  <i class="fa-solid fa-trash"></i>
              </button>
          </div>
      </div>
    `;
    container.insertAdjacentHTML('beforeend', itemHtml);
  });
}

// Remove item via API and reload data
function removeWishlistItem(productId) {
  // Optional: Add a temporary visual "loading" state to the clicked button here

  fetch("https://shoppystorenp.com/myapp/wishlist-remove", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, productId })
  })
  .then(res => res.json())
  .then(res => {
    // Re-fetch user data to guarantee UI is perfectly synced with the backend
    loaduserdata(); 
  })
  .catch(err => {
    console.error("Failed to remove wishlist item", err);
  });
}

// Toggle between Main Account View and Wishlist View
function toggleWishlistView() {
  const mainContent = document.getElementById("accountMainContent");
  const wishlistView = document.getElementById("wishlistView");
  
  // Check if currently hidden (or empty string if not explicitly set initially)
  if (wishlistView.style.display === "none" || wishlistView.style.display === "") {
    // Show wishlist
    mainContent.style.display = "none";
    wishlistView.style.display = "flex"; 
    
    // 3. Process the wishlist ONLY on the first toggle
    if (!isWishlistLoaded) {
      processWishlist(cachedWishlistData);
      isWishlistLoaded = true; // Mark as loaded so it doesn't refetch next time
    }
  } else {
    // Hide wishlist
    wishlistView.style.display = "none";
    mainContent.style.display = "block";
  }
}

// Extract and convert MM/DD/YYYY HH:mm to Date object
function parseUSDateTime(datetimeStr) {
  try {
    // Remove slashes and backslashes
    const cleanStr = datetimeStr.replace(/\\/g, "").trim();
    const [datePart, timePart] = cleanStr.split(" ");

    const [mm, dd, yyyy] = datePart.split("/").map(Number);
    const [hour, minute] = timePart.split(":").map(Number);

    return new Date(yyyy, mm - 1, dd, hour, minute);
  } catch (err) {
    console.error("Failed to parse date:", datetimeStr);
    return new Date(); // fallback to now
  }
}

function updateAccountAlertBox(alertString) {
  const parts = alertString.split(",").map(part => part.trim());

  if (parts.length < 4) {
    console.warn("Invalid alert string format.");
    return;
  }

  const [type, datetime, payment, title] = parts;

  // Try to parse relative time
  const alertDate = parseUSDateTime(datetime);
const now = new Date();
const diffMs = now - alertDate;
const diffSec = Math.floor(Math.abs(diffMs) / 1000);
const diffMin = Math.floor(diffSec / 60);
const diffHr = Math.floor(diffMin / 60);
const diffDay = Math.floor(diffHr / 24);
const diffWeek = Math.floor(diffDay / 7);
const diffMonth = Math.floor(diffDay / 30); // approximate
const diffYear = Math.floor(diffDay / 365); // approximate

let relativeTime = "just now";

if (diffMin < 1) {
  relativeTime = diffMs > 0 ? "just now" : "soon";
} else if (diffMin < 60) {
  relativeTime = `${diffMin} minute${diffMin !== 1 ? "s" : ""} ${diffMs > 0 ? "ago" : "from now"}`;
} else if (diffHr < 24) {
  relativeTime = `${diffHr} hour${diffHr !== 1 ? "s" : ""} ${diffMs > 0 ? "ago" : "from now"}`;
} else if (diffDay < 7) {
  relativeTime = `${diffDay} day${diffDay !== 1 ? "s" : ""} ${diffMs > 0 ? "ago" : "from now"}`;
} else if (diffWeek < 5) {
  relativeTime = `${diffWeek} week${diffWeek !== 1 ? "s" : ""} ${diffMs > 0 ? "ago" : "from now"}`;
} else if (diffMonth < 12) {
  relativeTime = `${diffMonth} month${diffMonth !== 1 ? "s" : ""} ${diffMs > 0 ? "ago" : "from now"}`;
} else {
  relativeTime = `${diffYear} year${diffYear !== 1 ? "s" : ""} ${diffMs > 0 ? "ago" : "from now"}`;
}

  // Update alert DOM
  document.getElementById("alertMeta").textContent = `Alert • ${type} • ${relativeTime}`;
  document.getElementById("alertTitle").innerHTML = `<strong>${title}</strong>`;
  document.getElementById("alertSubtext").textContent = `${payment} - Completed.`;
}


function clearCategoryView() {
  document.getElementById("categoryProducts").style.display = "none";
  document.getElementById("searchResults").style.display = "block";
  document.getElementById("recentSearches").style.display = "none";
  document.getElementById("searchInput").value = "";
}

function useRecentSearch(text) {
  document.getElementById("searchInput").value = text;
  handleSearch();
}

function goToProduct(id, name) {
  window.location.href = `product/page/{id}`;
}

// Optional debug logger
function debugLog(msg) {
  const el = document.getElementById("debugLog");
  if (el) el.innerHTML += `<div>${msg}</div>`;
  else console.log("DEBUG:", msg);
}

// Navigation helpers
function toggleAccountPopup() {
  const popup = document.getElementById("accountPopup");
  popup.classList.toggle("show");
}

const searchContainer = document.querySelector(".search-container");
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
const recentSearches1 = document.getElementById("recentSearches");

let isHovering = false;
let hideTimeout;

function showPopup() {
  clearTimeout(hideTimeout);
  if (searchInput.value.trim() === "") {
    recentSearches1.style.display = "block";
    searchResults.style.display = "none";
  } else {
    recentSearches1.style.display = "none";
    searchResults.style.display = "block";
  }
}

function hidePopup() {
  hideTimeout = setTimeout(() => {
    searchResults.style.display = "none";
    recentSearches1.style.display = "none";
  }, 1000);
}


// Listen for message from iframe to close the popup
window.addEventListener("message", (event) => {
  if (event.data.action === "closeChatPopup") {
    const popup = document.getElementById("chatPopup");
    if (popup) popup.classList.remove("open");
  }
});

//Flash Sale
function renderFlashSales(flashSaleItems) {
  const container = document.getElementById("flash-sale-container");
  container.innerHTML = ""; // Clear previous

  const nowMs = Date.now();

  // Sorting Logic (Same as before)
  flashSaleItems.sort((a, b) => {
    const sa = new Date(a.startTime).getTime();
    const ea = new Date(a.endTime).getTime();
    const sb = new Date(b.startTime).getTime();
    const eb = new Date(b.endTime).getTime();
    
    const rank = (s, e) => (nowMs >= e ? 2 : (nowMs >= s ? 0 : 1));
    const ra = rank(sa, ea);
    const rb = rank(sb, eb);

    if (ra !== rb) return ra - rb; 
    const ad = (a.product?.discountPercent || 0);
    const bd = (b.product?.discountPercent || 0);
    if (ra === 0) return (ad !== bd) ? bd - ad : ea - eb;
    if (ra === 1) return (sa !== sb) ? sa - sb : bd - ad;
    return eb - ea; 
  });

  flashSaleItems.forEach((item, index) => {
    const { title, startTime, endTime, product } = item;
    const now = Date.now();
    const startMs = new Date(startTime).getTime();
    const endMs = new Date(endTime).getTime();

    const hasStarted = now >= startMs;
    const hasEnded = now >= endMs;
    
    let statusText = "Upcoming";
    let statusClass = "upcoming";
    if (hasStarted && !hasEnded) { statusText = "Live"; statusClass = "live"; }
    else if (hasEnded) { statusText = "Ended"; statusClass = "ended"; }

    const totalStock = product.sold + product.left;
    const soldPercent = totalStock > 0 ? Math.min((product.sold / totalStock) * 100, 100).toFixed(1) : 0;

    const cardWrapper = document.createElement("div");
    cardWrapper.className = "flash-card-wrapper";

    // --- NEW SIMPLE TIMER HTML STRUCTURE ---
    cardWrapper.innerHTML = `
      <div class="flash-card-content">
        <div class="circuit-bg"></div>

        <div class="fs-header">
          <div class="fs-logo">
            <svg class="lightning-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" fill="#FF4D00" stroke="#FF8800" stroke-width="1.5" stroke-linejoin="round"/>
            </svg>
            <div class="fs-title">
              <span>FLASH</span><span>SALE</span>
            </div>
          </div>
          <div class="status-badge ${statusClass}">
            <div class="blink-dot"></div><span>${statusText}</span>
          </div>
        </div>

        <div class="timer-container" id="countdown-${index}">
           <span class="timer-label">Ends In</span>
           
           <div class="timer-values">
             <div class="time-group">
               <span class="time-num text-white h-val">00</span>
               <span class="time-unit">Hrs</span>
             </div>
             
             <div class="v-line"></div>
             
             <div class="time-group">
               <span class="time-num text-orange m-val">00</span>
               <span class="time-unit">Min</span>
             </div>
             
             <div class="v-line"></div>
             
             <div class="time-group">
               <span class="time-num text-orange s-val">00</span>
               <span class="time-unit">Sec</span>
             </div>
           </div>
        </div>

        <div class="banner" id="banner-${index}">
          <div class="banner-inner">
             <img src="${product.image.replaceAll('"', "")}" alt="${product.name}" />
             <div class="img-gradient"></div>
             <div class="save-badge">Save Rs.${product.savings}</div>
             <div class="shine-layer"></div>
          </div>
        </div>

        <div class="fs-info">
          <h2 class="fs-prod-title">${product.name}</h2>
          <div class="fs-stats">
            <span>Left <strong>${product.left}</strong></span>
            <span>Sold <strong>${product.sold}</strong></span>
          </div>
          <div class="fs-progress-bg">
            <div class="fs-progress-fill" style="width: ${hasStarted ? soldPercent : 0}%">
              <div class="fs-progress-thumb"></div>
            </div>
          </div>
        </div>

        <div class="fs-footer">
          <div class="price-group">
            <span class="price-curr">Rs.${parseInt(product.currentPrice)}</span>
            <div class="price-old-wrap">
              <span class="price-old">Rs.${parseInt(product.oldPrice)}</span>
              <span class="discount-badge-sm">-${product.discountPercent}%</span>
            </div>
          </div>
          <button class="buy-btn-neon ${!hasStarted ? 'disabled' : ''}">
            ${hasStarted ? 'Buy Now' : 'Soon'}
          </button>
        </div>
      </div>
    `;

    // --- NEW: Click Card to Scroll Center ---
    cardWrapper.addEventListener('click', (e) => {
        // Don't scroll if user clicked the Buy button (let that handle redirect)
        if (e.target.closest('.buy-btn-neon')) return;

        // Smoothly scroll this card to the center of the container
        cardWrapper.scrollIntoView({
            behavior: 'smooth',
            inline: 'center',
            block: 'nearest'
        });
    });

    // Buy Button Listener
    const buyBtn = cardWrapper.querySelector('.buy-btn-neon');
    if (buyBtn && hasStarted) {
      buyBtn.addEventListener('click', () => {
        window.location.href = `product/page/${product.productId}`;
      });
    }

    container.appendChild(cardWrapper);

    // --- UPDATED JS COUNTDOWN LOGIC (Simple Text) ---
    const countdownEl = cardWrapper.querySelector(`#countdown-${index}`);
    const labelEl = countdownEl.querySelector('.timer-label');
    
    // Select the simple spans
    const hEl = countdownEl.querySelector('.h-val');
    const mEl = countdownEl.querySelector('.m-val');
    const sEl = countdownEl.querySelector('.s-val');

    let phase = hasEnded ? 'ended' : (hasStarted ? 'ending' : 'starting');
    
    function updateTimer() {
      const now = Date.now();
      
      if (phase === 'ended') {
        labelEl.textContent = "Ended";
        return; 
      }

      let target = (phase === 'starting') ? startMs : endMs;
      labelEl.textContent = (phase === 'starting') ? "Starts In" : "Ends In";

      const distance = target - now;

      if (distance <= 0) {
        if (phase === 'starting') {
          phase = 'ending';
          const btn = cardWrapper.querySelector('.buy-btn-neon');
          if(btn) { btn.textContent = "Buy Now"; btn.classList.remove('disabled'); }
          cardWrapper.querySelector('.status-badge span').textContent = "Live";
          cardWrapper.querySelector('.status-badge').className = "status-badge live";
          return;
        } else {
          phase = 'ended';
          labelEl.textContent = "Ended";
          return;
        }
      }

      const hours = Math.floor(distance / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      // Simple Text Update
      if(hEl) hEl.textContent = String(hours).padStart(2, "0");
      if(mEl) mEl.textContent = String(minutes).padStart(2, "0");
      if(sEl) sEl.textContent = String(seconds).padStart(2, "0");
    }

    updateTimer();
    setInterval(updateTimer, 1000);

    // --- 3D Hover (Preserved) ---
    const banner = cardWrapper.querySelector(`#banner-${index}`);
    const inner = banner.querySelector('.banner-inner');
    const shine = inner.querySelector('.shine-layer');

    banner.style.perspective = "1000px";
    inner.style.transformStyle = "preserve-3d";
    inner.style.transition = "transform 0.1s ease, box-shadow 0.1s ease";

    banner.addEventListener("mousemove", e => {
      const rect = banner.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const rotateX = -(y - rect.height / 2) / 10;
      const rotateY = (x - rect.width / 2) / 10;
      inner.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.05)`;
      inner.style.boxShadow = "0 15px 40px rgba(0, 0, 0, 0.5)";
      const shineX = (x / rect.width) * 100;
      shine.style.left = `${shineX - 100}%`;
      shine.style.opacity = 1;
    });

    banner.addEventListener("mouseleave", () => {
      inner.style.transform = `rotateX(0deg) rotateY(0deg) scale(1)`;
      inner.style.boxShadow = "none";
      shine.style.opacity = 0;
    });
    
    // Mobile Check
    if (window.innerWidth <= 768 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      banner.style.perspective = "none";
      inner.style.transform = "none";
      inner.style.transition = "none";
      inner.style.boxShadow = "none";
      banner.onmousemove = null;
      banner.onmouseleave = null;
      shine.style.display = "none";
    }
  });
}
loadFlashSaleItems();
async function loadFlashSaleItems() {
  try {
    const res = await fetch('https://shoppystorenp.com/campaigns/flash-sale', {
      method: 'POST'
    });

    const flashSaleItems = await res.json();

    if (flashSaleItems.length === 0) {
      document.querySelector(".flash-sale-wrapper").style.display = "none";
      return;
    } else {
         document.querySelector(".flash-sale-wrapper").style.display = "block";
        renderFlashSales(flashSaleItems); // <- This should be defined elsewhere
        const flashEndTime = new Date().getTime() + (2 * 60 * 60 * 1000);
        showFlashSaleNotif(flashSaleItems, flashEndTime);
    }

  } catch (err) {
    console.error("Failed to load flash sale items:", err);
    document.querySelector(".flash-sale-wrapper").style.display = "none";
  }
}

function showFlashSaleNotif(flashSaleItems) {
  const notif = document.getElementById("flashNotif");
  const flashSale = document.querySelector(".flash-sale-wrapper");

  if (!flashSaleItems || flashSaleItems.length === 0) return;

  const first = flashSaleItems[0];
  const product = first.product;
  const extraCount = flashSaleItems.length - 1;
  const extraText = extraCount > 0 ? `+${extraCount}` : "View";

  // 1. Populate Images & Text
  const imgEl = document.getElementById("notifImg");
  if(imgEl) imgEl.src = product.image.replaceAll('"', "");
  
  const priceEl = document.getElementById("notifCurrentPrice");
  if(priceEl) priceEl.textContent = "Rs." + parseInt(product.currentPrice);
  
  const oldPriceEl = document.getElementById("notifOldPrice");
  if(oldPriceEl) oldPriceEl.textContent = "Rs." + parseInt(product.oldPrice);
  
  const discountEl = document.getElementById("notifDiscount");
  if(discountEl) discountEl.textContent = `-${product.discountPercent}%`;

  // 2. Name Truncation
  const nameEl = document.getElementById("notifName");
  if (nameEl) {
    nameEl.textContent = product.name || "";
    nameEl.title = product.name || "";
    // Simple inline truncation logic if utility isn't available
    if(nameEl.textContent.length > 35) {
        nameEl.textContent = nameEl.textContent.substring(0, 35) + "...";
    }
  }

  // 3. Stats (Sold/Left/Progress)
  const total = product.sold + product.left;
  const soldPercent = total > 0 ? Math.min((product.sold / total) * 100, 100) : 0;
  
  const progEl = document.getElementById("notifProgress");
  if(progEl) progEl.style.width = soldPercent.toFixed(1) + "%";
  
  const soldEl = document.getElementById("notifSold");
  if(soldEl) soldEl.textContent = product.sold;
  
  const leftEl = document.getElementById("notifLeft");
  if(leftEl) leftEl.textContent = product.left;

  // 4. Extra Badge
  const extraEl = document.getElementById("notifExtra");
  if(extraEl) extraEl.textContent = extraText;

  // 5. Timer Logic
  const startMs = new Date(first.startTime).getTime();
  const endMs = new Date(first.endTime).getTime();

  function fmt(t) { return String(t).padStart(2, "0"); }

  function updateNotifTimer() {
    const now = Date.now();
    const timerEl = document.getElementById("notifTimer");
    if(!timerEl) return;

    // Decide phase
    const phase = now >= endMs ? "ended" : (now >= startMs ? "ending" : "starting");
    
    if (phase === "ended") {
      timerEl.textContent = "Ended";
      return;
    }

    const target = phase === "starting" ? startMs : endMs;
    // Compact labels for notification
    const prefix = phase === "starting" ? "Starts: " : "Ends: "; 
    
    const distance = target - now;
    if(distance < 0) { timerEl.textContent = "00:00:00"; return; }

    const h = Math.floor(distance / (1000 * 60 * 60));
    const m = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((distance % (1000 * 60)) / 1000);

    timerEl.textContent = `${prefix}${fmt(h)}:${fmt(m)}:${fmt(s)}`;
  }

  // Run timer
  setInterval(updateNotifTimer, 1000);
  updateNotifTimer();

  // 6. Visibility & Scroll Logic
  function checkVisibility() {
    if(!flashSale) return;
    const rect = flashSale.getBoundingClientRect();
    
    // Check if flash sale section is visible in viewport
    const isVisible = rect.top < window.innerHeight && rect.bottom > 0;

    const arrow = document.getElementById("notifArrow");
    if (arrow) {
        if (rect.top > window.innerHeight) {
        arrow.textContent = "↓"; // Section is below
        } else if (rect.bottom < 0) {
        arrow.textContent = "↑"; // Section is above
        } else {
        arrow.textContent = "→"; // Inside
        }
    }

    // Show notification ONLY if flash sale section is NOT visible
    if (!isVisible) {
      notif.classList.add("show");
    } else {
      notif.classList.remove("show");
    }
  }

  // Click to scroll
  notif.addEventListener("click", () => {
    flashSale.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  window.addEventListener("scroll", checkVisibility, { passive: true });
  checkVisibility(); // Initial check
}


function adjustNotifPosition() {
  const nav = document.querySelector('.bottom-nav');
  const notif = document.querySelector('.flash-sale-notif');

  if (nav && notif) {
    if (window.innerWidth <= 600) {
      const navHeight = nav.offsetHeight;
      notif.style.bottom = (navHeight - 5) + "px"; // snug to bottom-nav
    } else {
      // Reset for desktop so it doesn’t stick in wrong place
      notif.style.bottom = "20px";
    }
  }
}

// Run on load + on resize
window.addEventListener("load", adjustNotifPosition);
window.addEventListener("resize", adjustNotifPosition);

// Trim text to fit the element's current width, with "…" appended.
// Uses binary search for speed and re-runs on size changes.
function truncateToFit(el, suffix = "…") {
  if (!el) return;

  // Keep the full text safe once
  const full = (el.dataset.fullText ?? el.textContent ?? "").trim();
  el.dataset.fullText = full;

  // Reset and early exit if it already fits
  el.textContent = full;
  if (el.clientWidth === 0) return;               // hidden or not laid out yet
  if (el.scrollWidth <= el.clientWidth) return;    // fits already

  // Binary search to find the longest fitting substring
  let lo = 0, hi = full.length, best = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    el.textContent = full.slice(0, mid) + suffix;
    if (el.scrollWidth <= el.clientWidth) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  el.textContent = full.slice(0, best) + suffix;
}

// Re-run truncation when layout is ready and when size changes
function setupNameTruncation() {
  const nameEl = document.getElementById("notifName"); // your name target
  if (!nameEl) return;

  // ensure we measure after layout/paint
  const run = () => truncateToFit(nameEl);

  // do 2 RAFs to be safe (layout, then paint)
  requestAnimationFrame(() => requestAnimationFrame(run));

  // on window resize
  window.addEventListener("resize", run, { passive: true });

  // observe element width changes (e.g., different prices/timer widths)
  const ro = new ResizeObserver(run);
  ro.observe(nameEl);

  // if you ever update the name text dynamically, call run() again
}
