
  function toggleChatSigninPopup() {
    const popup = document.getElementById("chatSigninPopup");
    popup.classList.toggle("show");
  }

  // Function to create the chat popup only for desktop devices
  function createChatPopup() {
    // Check if device is desktop AND the popup hasn't been created yet to prevent duplicates
    if (window.innerWidth > 768 && !document.getElementById('chatPopup')) {
      const chatPopup = document.createElement('div');
      chatPopup.id = 'chatPopup';
      chatPopup.classList.add('chat-popup');

      const iframe = document.createElement('iframe');
      iframe.src = '/chat.html'
      iframe.frameBorder = '0';

      chatPopup.appendChild(iframe);
      document.body.appendChild(chatPopup);
    }
  }

  // Function to toggle chat popup visibility or redirect based on device
  function toggleChatPopup() {
    if (window.innerWidth <= 768) {
      // Redirect to chat.html for mobile devices
      goToPageWithParams('chat.html');
    } else {
      // 1. Check if the popup exists. If the user clicked before it loaded, create it NOW.
      let popup = document.getElementById('chatPopup');
      if (!popup) {
        createChatPopup();
        popup = document.getElementById('chatPopup'); // Re-select after creating
      }
      
      // 2. Toggle the visibility
      if (popup) {
        popup.classList.toggle('open');
      }
    }
  }

  // Listen for message from iframe to close the popup
  window.addEventListener("message", (event) => {
    if (event.data.action === "closeChatPopup") {
      const popup = document.getElementById("chatPopup");
      if (popup) popup.classList.remove("open");
    }
  });

  // Use DOMContentLoaded instead of load. This fires as soon as the HTML is parsed,
  // without waiting for heavy images/iframes to finish downloading.
  /*window.addEventListener('DOMContentLoaded', createChatPopup);*/
