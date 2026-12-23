const moon = document.querySelector("#celestial-moon");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let timer;

function scheduleCover() {
  window.clearInterval(timer);
  if (reducedMotion.matches) moon.classList.remove("is-current");
  if (document.hidden || reducedMotion.matches) return;
  timer = window.setInterval(() => {
    if (!moon.naturalWidth) return;
    moon.classList.toggle("is-current");
  }, 5000);
}

document.addEventListener("visibilitychange", scheduleCover);
reducedMotion.addEventListener("change", scheduleCover);
scheduleCover();
