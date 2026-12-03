
  const headerWrapper = document.getElementById("siteHeader");
  
  // Logic to handle the "Glassy" look on scroll
  function handleScroll() {
    if (window.scrollY > 20) {
      // Add 'scrolled' class if user has scrolled down more than 20px
      headerWrapper.classList.add("scrolled");
    } else {
      // Remove class if at the very top
      headerWrapper.classList.remove("scrolled");
    }
  }

  // Listen for scroll events
  window.addEventListener("scroll", handleScroll);

  function toggleMobileMenu() {
  const menu = document.getElementById('mobileMenu');
  menu.classList.toggle('active');
  
  // Optional: Prevent scrolling main page when menu is open
  if (menu.classList.contains('active')) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
}
// Function to update the Liquid Lens position
function updateNavLens() {
    const lens = document.querySelector('.nav-lens');
    const activeItem = document.querySelector('.nav-item.active');
    const nav = document.querySelector('.bottom-nav');
    
    if (activeItem && lens && nav) {
        // Calculate the center position
        const itemRect = activeItem.getBoundingClientRect();
        const navRect = nav.getBoundingClientRect();
        const lensWidth = lens.offsetWidth;
        
        // Center the lens over the active item
        const newLeft = (itemRect.left - navRect.left) + (itemRect.width / 2) - (lensWidth / 2);
        
        lens.style.left = `${newLeft}px`;
    }
}

function updateNavLens() {
    const lens = document.querySelector('.nav-lens');
    const activeItem = document.querySelector('.nav-item.active');
    const nav = document.querySelector('.bottom-nav');
    
    if (activeItem && lens && nav) {
        // 1. Calculate Position
        const itemRect = activeItem.getBoundingClientRect();
        const navRect = nav.getBoundingClientRect();
        
        // Center the lens relative to the active item
        const newLeft = (itemRect.left - navRect.left) + (itemRect.width / 2) - (lens.offsetWidth / 2);
        
        lens.style.left = `${newLeft}px`;

        // 2. Trigger "Liquid Squeeze" Animation
        lens.classList.remove('squeezing');
        void lens.offsetWidth; // Force Reflow (restarts animation)
        lens.classList.add('squeezing');
    }
}

// Click Handler
function setActiveNav(element) {
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    element.classList.add('active');
    updateNavLens();
}

// Initialize
window.addEventListener('load', updateNavLens);
window.addEventListener('resize', updateNavLens);
// Run shortly after load to ensure fonts/icons are ready
document.addEventListener("DOMContentLoaded", () => { setTimeout(updateNavLens, 100); });
