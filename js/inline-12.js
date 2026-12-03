
  window.addEventListener("DOMContentLoaded", () => {
    const isAndroid = /android/i.test(navigator.userAgent || navigator.vendor || window.opera);

    if (isAndroid) {
      document.getElementById("androidDownloadBtn").style.display = "none";//block
    } else {
      document.getElementById("androidDownloadBtn").style.display = "none";
    }
  });
