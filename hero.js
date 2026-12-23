const hero = document.querySelector(".hero");
const renders = Array.from(hero.querySelectorAll(".hero-images img"));
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let activeRender = 0;
let heroTimer;

function scheduleHero() {
  window.clearInterval(heroTimer);
  if (motionPreference.matches || document.hidden) return;
  heroTimer = window.setInterval(() => {
    if (hero.matches(":focus-within")) return;
    const next = (activeRender + 1) % renders.length;
    if (!renders[next].naturalWidth) return;

    renders[activeRender].classList.remove("is-current");
    renders[activeRender].setAttribute("aria-hidden", "true");
    renders[next].classList.add("is-current");
    renders[next].removeAttribute("aria-hidden");
    activeRender = next;
  }, 5000);
}

motionPreference.addEventListener("change", scheduleHero);
document.addEventListener("visibilitychange", scheduleHero);
scheduleHero();
