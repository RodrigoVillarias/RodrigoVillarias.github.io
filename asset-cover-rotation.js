const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const covers = Array.from(document.querySelectorAll(".asset-cover-rotation"), (element) => ({
  images: Array.from(element.querySelectorAll("img")),
  index: 0,
}));
let rotation;

function scheduleRotation() {
  window.clearInterval(rotation);
  if (motion.matches || document.hidden) return;
  rotation = window.setInterval(() => {
    for (const cover of covers) {
      const next = (cover.index + 1) % cover.images.length;
      const image = cover.images[next];
      if (!image.complete || !image.naturalWidth) continue;
      cover.images[cover.index].classList.remove("is-current");
      image.classList.add("is-current");
      cover.index = next;
    }
  }, 6000);
}

motion.addEventListener("change", scheduleRotation);
document.addEventListener("visibilitychange", scheduleRotation);
scheduleRotation();
