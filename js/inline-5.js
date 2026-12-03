
  function updateBannerImages() {
    const isMobile = window.innerWidth <= 768;
    const banners = document.querySelectorAll('.responsive-banner');

    banners.forEach(img => {
      const newSrc = isMobile ? img.dataset.srcMobile : img.dataset.srcDesktop;
      if (img.src !== newSrc) {
        img.src = newSrc;
      }
    });
  }

  // Run on page load and screen resize
  window.addEventListener('DOMContentLoaded', updateBannerImages);
  window.addEventListener('resize', updateBannerImages);
