const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

document.querySelectorAll(".detail").forEach((gallery, galleryIndex) => {
  const links = Array.from(gallery.querySelectorAll("a"));
  const slides = document.createElement("div");
  slides.className = "example-slides";
  gallery.prepend(slides);
  slides.append(...links);

  const controls = document.createElement("div");
  controls.className = "example-controls";
  const title = gallery.closest("article").querySelector("h3").textContent;
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", `${title} examples`);
  gallery.append(controls);

  let current = 0;
  let playing = !reducedMotion.matches;

  function show(index) {
    current = (index + links.length) % links.length;
    links.forEach((link, position) => {
      const active = position === current;
      link.classList.toggle("is-current", active);
      link.inert = !active;
    });
  }

  function addButton(label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.addEventListener("click", action);
    controls.append(button);
    return button;
  }

  addButton("Previous example", () => select(-1));
  addButton("Next example", () => select(1));

  let timer;
  function schedule(delay = 5600) {
    window.clearTimeout(timer);
    if (!playing || document.hidden) return;
    timer = window.setTimeout(() => {
      if (!gallery.matches(":hover, :focus-within")) show(current + 1);
      schedule();
    }, delay);
  }

  function select(step) {
    playing = false;
    show(current + step);
    schedule();
  }

  reducedMotion.addEventListener("change", (event) => {
    if (event.matches) playing = false;
    schedule();
  });
  document.addEventListener("visibilitychange", () => schedule());
  show(0);
  schedule(5600 + galleryIndex * 950);
});
