
document.addEventListener("DOMContentLoaded", () => {
  const banner = document.getElementById('dynamicSpinBanner');
  if (!banner) return;

  try {
    const nDate = new Date(new Date().toLocaleString("en-US", {timeZone: "Asia/Kathmandu"}));
    const day = nDate.getDay();
    if (day === 5 || day === 6) {
      banner.style.display = 'block';
    } else {
      banner.style.display = 'none';
    }
  } catch (e) {
    console.error("Failed to calculate date for spin banner", e);
  }
});
