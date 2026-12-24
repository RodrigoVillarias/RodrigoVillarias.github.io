const rail = document.querySelector('.rail');
const [prev, next] = document.querySelectorAll('.steps button');
const toggleLanguage = document.querySelector('.language-toggle');
document.querySelector('#locale').onclick = () => toggleLanguage.click();
document.querySelector('.showcase').id = 'home';
document.querySelector('header.top').removeAttribute('id');
const github = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.14c-3.21.7-3.89-1.36-3.89-1.36-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.69.42.36.79 1.06.79 2.14v3.18c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z"/></svg>';
for (const project of document.querySelectorAll('#work .grid > article')) {
  const frame = document.createElement('div');
  frame.className = 'frame';
  const cover = project.querySelector('a').cloneNode(true);
  cover.removeAttribute('class');
  cover.draggable = false;
  cover.querySelector('img').loading = 'eager';
  const name = document.createElement('strong');
  name.textContent = project.querySelector('h3').textContent;
  cover.append(name);
  const repo = document.createElement('a');
  repo.className = 'repo';
  repo.href = project.querySelector('a[href^="https://github.com/"]')?.href ?? 'https://github.com/space-sim/spacesim-dev';
  repo.setAttribute('aria-label', name.textContent + ' · GitHub');
  repo.innerHTML = github;
  frame.append(cover, repo);
  rail.append(frame);
}
const frames = [...rail.children];
const stride = () => frames[1].offsetLeft - frames[0].offsetLeft;
const index = () => Math.max(0, Math.min(frames.length-1, Math.round(rail.scrollLeft / stride())));
function update() {
  const i = index();
  frames.forEach((card, j) => card.classList.toggle('current', i === j));
  prev.disabled = i === 0; next.disabled = i === frames.length - 1;
  document.querySelector('.steps output').value = `0${i+1} / 0${frames.length}`;
}
function move(i) {
  rail.scrollTo({left:i * stride(), behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
}
rail.addEventListener('scroll', update);
prev.onclick = () => move(index()-1); next.onclick = () => move(index()+1);
rail.onkeydown = e => {
  if (['ArrowLeft','ArrowRight'].includes(e.key)) { e.preventDefault(); move(index() + (e.key === 'ArrowLeft' ? -1 : 1)); }
};
let lastWheel = -Infinity;
rail.addEventListener('wheel', e => {
  if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const target = index() + Math.sign(e.deltaY);
  if (target < 0 || target >= frames.length) return;
  e.preventDefault();
  if (e.timeStamp - lastWheel > 320) { move(target); lastWheel = e.timeStamp; }
}, {passive:false});
let drag, moved = false;
rail.onpointerdown = e => {
  moved = false;
  if (e.pointerType === 'mouse' && e.button === 0 && !e.target.closest('.repo')) drag = {x:e.clientX, left:rail.scrollLeft};
};
rail.onpointermove = e => {
  if (!drag || !e.buttons || (!moved && Math.abs(e.clientX-drag.x)<5)) return;
  moved = true; rail.setPointerCapture(e.pointerId); rail.classList.add('dragging');
  rail.scrollLeft = drag.left + drag.x - e.clientX;
};
rail.onpointerup = rail.onpointercancel = () => {
  drag = null; rail.classList.remove('dragging'); if (moved) move(index());
};
rail.addEventListener('click', e => { if (moved && e.detail) e.preventDefault(); }, true);
update();
