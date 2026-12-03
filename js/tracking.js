(async () => {
  const userId = sessionStorage.getItem("UserId");;
  if (!userId) return;

  let pageTitle = document.title || "Unknown Page";
  let pageStatus = `${pageTitle}`;

  async function updateStatus(isOnline) {
      pageTitle = document.title || "Unknown Page";
      pageStatus = `${pageTitle}`;
    try {
      await fetch("https://shoppystorenp.com/myapp/update-active-status", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          userId,
          status: `[${isOnline ? `"Online"` : `"Offline"`},"${pageStatus}"]`
        })
      });
    } catch (err) {
      console.warn("Failed to update active status:", err);
    }
  }

  // Initial online status
  updateStatus(true);

  // Update every 5 seconds if visible
  let interval = setInterval(() => {
    if (document.visibilityState === "visible") {
      updateStatus(true);
    }
  }, 5000);

  // Detect tab visibility change
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      updateStatus(false);
    } else if (document.visibilityState === "visible") {
      updateStatus(true);
    }
  });

  // Set to offline when tab is closed
  window.addEventListener("beforeunload", async () => {
    await updateStatus(false);
  });
})();
