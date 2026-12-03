
/* =========================================
   CATEGORY NAV — click-to-scroll + scroll-spy
   ========================================= */
document.addEventListener('DOMContentLoaded', function () {
  const row = document.getElementById('browseCategoriesRow');
  if (!row) return;

  const chips = Array.from(row.querySelectorAll('.category-chip'));
  const HEADER_OFFSET = 90; // match your fixed header height

  // Resolve each chip to its actual target section element
  const sections = chips
    .map((chip) => ({
      chip,
      el: document.getElementById(chip.getAttribute('data-target'))
    }))
    .filter((s) => {
      if (!s.el) {
        console.warn(`Category nav: no section found with id="${s.chip.getAttribute('data-target')}"`);
      }
      return s.el;
    });

  function setActive(chip) {
    chips.forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
  }

  // --- Click a chip: scroll smoothly to its section ---
  let isClickScrolling = false;
  let clickTimeout;

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const targetEl = document.getElementById(chip.getAttribute('data-target'));
      if (!targetEl) return;

      setActive(chip);

      // Pause scroll-spy briefly so it doesn't fight the smooth scroll
      isClickScrolling = true;
      clearTimeout(clickTimeout);
      clickTimeout = setTimeout(() => { isClickScrolling = false; }, 800);

      const elementPosition = targetEl.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - HEADER_OFFSET;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    });
  });

  // --- Scroll-spy: auto-highlight the chip for whichever section is in view ---
  if ('IntersectionObserver' in window && sections.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (isClickScrolling) return; // don't override a click-triggered scroll

        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const match = sections.find((s) => s.el === entry.target);
            if (match) setActive(match.chip);
          }
        });
      },
      {
        root: null,
        // Treat a section as "active" once it reaches just below the header
        // and while it occupies the top 40% of the viewport
        rootMargin: `-${HEADER_OFFSET}px 0px -60% 0px`,
        threshold: 0
      }
    );

    sections.forEach((s) => observer.observe(s.el));
  }
});
