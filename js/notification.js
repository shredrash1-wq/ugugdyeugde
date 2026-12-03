function showNotification(title, subtitle, icon) {
  const notif = document.createElement("div");
  notif.className = "shoppy-notif";

  notif.innerHTML = `
    <div style="display: flex; align-items: center; gap: 12px; width: 100%;">
      ${icon ? `<img src="${icon}" alt="icon">` : ''}
      <div class="notif-text">
        <div class="notif-title">${title}</div>
        <div class="notif-sub">${subtitle}</div>
      </div>
      <div class="notif-close" onclick="this.parentElement.parentElement.remove()">×</div>
    </div>
    <div class="notif-progress"></div>
  `;

  document.getElementById("notif-container").appendChild(notif);

  // ✅ Play sound
  const audio = new Audio("https://shoppystorenp.com/Sounds/Receiver_Tone.mp3");
  audio.play().catch((e) => {
    console.warn("Audio playback failed:", e);
  });

  // ✅ Auto-remove after 10 seconds
  setTimeout(() => notif.remove(), 10000);
}

function GetNotification(){
  if (userId) {
  setInterval(async () => {
    try {
      const res = await fetch("https://shoppystorenp.com/myapp/check-notification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ userId })
      });

      const data = await res.json();
      if (data.show) {
        showNotification(data.title, data.subtitle, data.icon);
      }
    } catch (err) {
      console.warn("Failed to check notifications:", err);
    }
  }, 10000); // every 10 seconds
}
}
