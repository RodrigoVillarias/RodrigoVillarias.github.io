const viewer = document.querySelector(".image-viewer");
const fullImage = viewer.querySelector("img");

document.addEventListener("click", (event) => {
  const link = event.target.closest(".fantasy-well-gallery .render-link");
  if (viewer.open || !link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  fullImage.src = link.href;
  fullImage.alt = link.querySelector("img").alt;
  viewer.showModal();
});

viewer.addEventListener("click", (event) => {
  if (event.target === viewer || event.target === fullImage) viewer.close();
});
