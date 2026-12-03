
    // Collect client info
    function getClientInfo() {
      return {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        screen: {
          width: window.screen.width,
          height: window.screen.height,
        },
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        timeOpened: new Date().toISOString(),
      };
    }

    // Send to backend
    async function sendLog() {
      const data = getClientInfo();
      console.log(data);
      try {
        await fetch("https://shoppystorenp.com/route/log-stats", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
      } catch (err) {
        console.error("Error sending log:", err);
      }
    }

    // Run on page load
    sendLog();
  