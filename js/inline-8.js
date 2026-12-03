
    // Step 1: Fetch Firebase config and initialize app
    const firebaseReady = fetch('https://shoppystorenp.com/myapp/firebase-config')
      .then(res => res.json())
      .then(config => {
        if (!firebase.apps.length) {
          firebase.initializeApp(config);
        }
      })
      .catch(err => {
        console.error("Failed to initialize Firebase:", err);
      });
  