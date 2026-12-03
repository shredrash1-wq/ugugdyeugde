
    (() => {
  const dust = document.getElementById('dust');
  const n = window.innerWidth < 768 ? 20 : 60; // 20 particles on mobile
  for(let i=0;i<n;i++){
    const s=document.createElement('span');
    s.style.left = (Math.random()*100)+'%';
    s.style.top = (Math.random()*100)+'%';
    s.style.animationDelay = (Math.random()*6)+'s';
    s.style.opacity = .3 + Math.random()*.7;
    dust.appendChild(s);
  }
})();
window.addEventListener("load", () => finishLoading());
setTimeout(() => finishLoading(), 4000); // fallback 4s max

function finishLoading() {
  const loader = document.getElementById("loader");
  if (loader) loader.style.display = "none";
}

  