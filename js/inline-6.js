
  // Cycle the desktop chat-button messages every 10s
  (function () {
    var track = document.getElementById('chatButtonMsgTrack');
    if (!track) return;
    var msgs = track.querySelectorAll('.chat-button__msg');
    if (msgs.length < 2) return;
    var idx = 0;
    setInterval(function () {
      msgs[idx].classList.remove('is-active');
      idx = (idx + 1) % msgs.length;
      msgs[idx].classList.add('is-active');
    }, 10000);
  })();
