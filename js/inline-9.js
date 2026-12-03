
  // Step 2: Use Firebase after it's initialized
  firebaseReady.then(() => {
    const auth = firebase.auth();
    const db = firebase.database();

    const signInBtn = document.getElementById('headerSignIn');
    const userDiv = document.getElementById('headerUser');
    const userNameEl = document.getElementById('headerUserName');
    const bottomaccount = document.getElementById('bottomaccount');
    const bottomchat = document.getElementById('bottomchat');
    const accountLoginOverlay = document.getElementById('accountLoginOverlay');
    const accountPopupContent = document.getElementById('accountPopupContent');

    auth.onAuthStateChanged(user => {
      if (user) {
        // User signed in
        signInBtn.style.display = 'none';
        userDiv.style.display = 'flex';
        userNameEl.textContent = user.displayName || user.email.split('@')[0];
        loadInitialCartData();
        if(bottomaccount) bottomaccount.style.display = 'block';
        if(bottomchat) bottomchat.style.display = 'block';
        if (accountLoginOverlay) accountLoginOverlay.style.display = 'none';
        if (accountPopupContent) accountPopupContent.style.display = 'block';
        if(bottomchat) bottomchat.onclick = () => goToPageWithParams('chat.html');
      } else {
        // Not signed in
        if (accountLoginOverlay) accountLoginOverlay.style.display = 'flex';
        if (accountPopupContent) accountPopupContent.style.display = 'none';
        if(bottomchat) bottomchat.onclick = () => toggleChatSigninPopup();

        // --- GOOGLE ONE TAP POPUP TRIGGER ---
        // Detect if the user is on a mobile device
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;

        // Only show Google One Tap if it is NOT a mobile device
        if (!isMobile && window.google && google.accounts) {
          google.accounts.id.initialize({
            client_id: "426754718453-8vr1f1mkr92nu2cef9pun583o3jvgavc.apps.googleusercontent.com", 
            callback: handleGoogleOneTapResponse,
            cancel_on_tap_outside: false
          });
          // Show the popup
          google.accounts.id.prompt();
        }
      }
    });

    // Handle the response from the Google Popup
    window.handleGoogleOneTapResponse = function(response) {
      // Create a Firebase credential from the Google ID token
      const credential = firebase.auth.GoogleAuthProvider.credential(response.credential);
      
      auth.signInWithCredential(credential)
        .then((result) => {
          const user = result.user;
          const isNew = result.additionalUserInfo && result.additionalUserInfo.isNewUser;
          
          if (isNew) {
            // Mirroring your auth.html logic: save new user to your backend
            fetch('https://shoppystorenp.com/myapp/create-user', {
              method: 'POST', 
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                uid: user.uid, 
                email: user.email, 
                name: user.displayName || user.email.split('@')[0], 
                dob: '',
                cf_token: '' // Passing empty as Turnstile isn't on index.html
              })
            }).catch(e => console.error("Failed to save One Tap user data", e));
          }
          console.log("Successfully logged in via Google One Tap");
        })
        .catch((error) => {
          console.error("Firebase One Tap sign-in error:", error.message);
        });
    };

    window.goToSignIn = () => {
      sessionStorage.setItem('redirectAfterLogin', window.location.href);
      window.location.href = 'auth.html';
    };

    // Sign-in redirect
    signInBtn.addEventListener('click', () => {
      sessionStorage.setItem('redirectAfterLogin', window.location.href);
      window.location.href = 'auth.html';
    });

    // Logout handler
    window.logoutUser = () => {
      auth.signOut().then(() => {
        window.location.href = 'auth.html';
      });
    };
  });
