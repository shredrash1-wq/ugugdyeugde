window.onload = () => {
  // Step 1: Fetch config from backend and initialize Firebase
  fetch('https://shoppystorenp.com/myapp/firebase-config')
    .then(res => res.json())
    .then(config => {
      if (!firebase.apps.length) {
        firebase.initializeApp(config);
      }

      const auth = firebase.auth();
      const db = firebase.database();

      // Step 2: Authentication state handling
      function checkUserStatus() {
        auth.onAuthStateChanged(user => {
          // Determine the current HTML file (ignoring query string)
          let page = window.location.pathname.split('/').pop();
          if (!page) page = 'index.html';

          if (!user) {
            // If not on index.html, search.html, product.html, OR auth.html, redirect to auth.html
            if (
              page !== 'index.html' &&
              page !== 'search.html' &&
              page !== 'chat.html' &&
              page !== 'product.html' &&
              page !== 'auth.html' && // <-- Added this to prevent infinite reloading on the login page itself
              !window.location.pathname.startsWith('/product/page/')
            ) {
              console.warn('Not logged in — redirecting to auth.html from', page);
              window.location.href = 'https://shoppystorenp.com/auth.html';
            }
            return;
          }

          // --- USER IS LOGGED IN ---
          sessionStorage.setItem("UserId", user.uid);

          // If they are on the auth page but already logged in, redirect them away
          if (page === 'auth.html') {
            const redirectUrl = sessionStorage.getItem('redirectAfterLogin');
            if (redirectUrl) {
              sessionStorage.removeItem('redirectAfterLogin'); // Clear it so it doesn't get stuck
              window.location.href = redirectUrl;              // Send them back to buy.html
            } else {
              window.location.href = 'index.html';             // Default fallback if no redirect is set
            }
          }
        });
      }

      // Initial check when the page loads
      checkUserStatus();

      // Check user status every 5 seconds (5000 milliseconds)
      setInterval(checkUserStatus, 5000);

      // Step 3: Logout function
      window.logoutUser = () => {
        auth.signOut().then(() => {
          window.location.href = "auth.html";
        });
      };
    })
    .catch(err => {
      console.error('Failed to load Firebase config or initialize:', err);
    });
};