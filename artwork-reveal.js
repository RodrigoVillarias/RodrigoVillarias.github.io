if ("IntersectionObserver" in window &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const grid = document.querySelector("#work > .grid");
  const cards = grid.querySelectorAll(":scope > article");
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= 0.1) {
        entry.target.classList.add("artwork-visible");
      } else if (!entry.isIntersecting) {
        entry.target.classList.remove("artwork-visible");
      }
    }
  }, { threshold: [0, 0.1] });

  grid.classList.add("artwork-reveal");
  for (const card of cards) observer.observe(card);
}
