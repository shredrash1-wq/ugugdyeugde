
  // 1. Hardware Check (Static Spec Filter)
  (function() {
    var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    var cpuCores = navigator.hardwareConcurrency || 8; 
    var ram = navigator.deviceMemory || 8; 
    var isLowSpec = !isIOS && (cpuCores < 4 || ram < 3);
    var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || isLowSpec) {
      document.body.classList.add('low-perf');
      console.log("⚠️ Low Performance Mode Enabled (Low Spec Hardware)");
    } else {
      console.log("🚀 High Performance Mode Initialized");
    }
  })();

  // 2. Real-Time FPS Watchdog (Runs ONLY after page is settled)
  window.addEventListener('load', function() {
    // If already flagged by hardware specs, skip test
    if (document.body.classList.contains('low-perf')) return;

    // Wait 1.2 seconds after load so initial network/parsing bursts are finished
    setTimeout(function() {
      var frameCount = 0;
      var startTime = performance.now();
      var testDuration = 1000; // Sample over 1 full second

      function checkFPS() {
        frameCount++;
        var elapsed = performance.now() - startTime;
        
        if (elapsed >= testDuration) {
          var fps = Math.round((frameCount / elapsed) * 1000);
          
          // Switch to low-perf only if sustained FPS drops below 30
          if (fps < 30) {
            document.body.classList.add('low-perf');
            console.log("📉 Real Lag Detected (" + fps + "fps). Switching to Low Perf mode.");
          } else {
            console.log("✅ Liquid Glass Active (" + fps + "fps)");
          }
          return;
        }
        requestAnimationFrame(checkFPS);
      }
      
      requestAnimationFrame(checkFPS);
    }, 1200);
  });
