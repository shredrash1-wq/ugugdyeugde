
  // FIX 1: Prevent Home Page Reload
  function handleHomeClick(element) {
    // Check if we are already on the home page
    const path = window.location.pathname;
    const isHome = path.endsWith("index.html") || path === "/";

    if (isHome) {
      // Just update the visual nav, scroll to top, but DO NOT reload
      setActiveNav(element);
      window.scrollTo({ top: 0, behavior: 'smooth' }); 
    } else {
      // Actually navigate
      setActiveNav(element);
      goToPageWithParams('index.html');
    }
  }

  // FIX 2: Reset Nav to Home when closing Account Popup
  function closeAccountAndResetNav() {
    // 1. Close the popup (using your existing function)
    toggleAccountPopup();
    
    // 2. Find the Home Nav button
    const homeBtn = document.getElementById('nav-home');
    
    // 3. Set Home as active immediately
    if (homeBtn) {
      setActiveNav(homeBtn);
    }
  }
