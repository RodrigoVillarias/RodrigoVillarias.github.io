import {catalog,projectLink} from './catalog.js';
import Navigation from './Navigation.jsx';
import { paintGlass } from './slideGlass.js';
import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import parse from 'html-react-parser';
import source from '../index.html?raw';
import './showcase.css';

const albums = import.meta.glob([
  '../carla-environments.html', '../aerosim.html', '../space-simulation.html',
  '../carla-vehicles.html', '../carla-ue4.html', '../stylized.html'
], {query: '?raw', import: 'default', eager: true});

const original = new DOMParser().parseFromString(source, 'text/html');
const fragment = location.hash.slice(1);
const route = location.pathname.replace(/\/index\.html$|\/$/, '');
const path = route === '/home' ? '' : route;
const oldRoutes = {work:'projects', 'more-projects':'projects', 'stylized-art':'projects', aerosim:'projects', projects:'projects', about:'about', contact:'about'};
if (!path && Object.hasOwn(oldRoutes,fragment)) location.replace('/'+oldRoutes[fragment]+location.hash);
const sections = ['work','more-projects','stylized-art'].map(id=>original.getElementById(id));
const contact = original.getElementById('contact');
const email = original.querySelector('a[href^="mailto:"]');
contact.prepend(email);
const projects = new Map();
const covers = new Map();
function bilingual([en,es]) {
  return <><span lang="en">{en}</span><span lang="es">{es}</span></>;
}
function projectHref(entry) {
  return (entry.matches('a') ? entry : entry.querySelector('a')).getAttribute('href');
}
function github(entry) {
  return entry.querySelector('a[href^="https://github.com/"]')?.href;
}
function addCard(entry, repo, category) {
  const href = projectHref(entry);
  const key = new URL(href, document.baseURI).pathname;
  if (projects.has(key)) return;
  projects.set(key, {
    category,
    href, image: href === 'modular-buildings.html' ? 'media/modular-buildings/01.webp' : entry.querySelector('img').getAttribute('src'),
    title: href === 'darpa-ue4.html' ? 'DARPA' : entry.querySelector('h2,h3').textContent.replace(/\s*→\s*$/, '').trim(),
    repo: github(entry) ?? repo
  });
}
for (const section of sections) {
  const entries = section.matches('a') ? [section] : section.querySelectorAll('.grid > article');
  for (const entry of entries) {
    const href = projectHref(entry);
    const albumSource = albums[`../${href}`];
    const album = albumSource && new DOMParser().parseFromString(albumSource, 'text/html');
    const group=catalog.find(g=>g.albums.includes(href.replace(/\.html$/,'')));
    const category=group.title;
    if(href===group.albums[0]+'.html') covers.set(category, { category, href, title:category, cover:true,
      action:album ? ['Explore projects →','Explorar proyectos →'] : ['View project →','Ver proyecto →'],
      extra:!album ? {href:entry.querySelector('.project-links > a').href, label:href==='darpa-ue4.html' ? ['Intel announcement ↗','Anuncio de Intel ↗'] : ['Official project page ↗','Página oficial ↗']} : null,
      repo:github(entry) ?? (href === 'space-simulation.html' ? 'https://github.com/space-sim/spacesim-dev' : undefined) });
    if (!albumSource) {
      addCard(entry, undefined, category);
      continue;
    }
    for (const project of album.querySelectorAll('.album-grid > .album-project:not(.album-collection), .stylized-feature, .stylized-grid > article')) {
      addCard(project, undefined, category);
    }
  }
}
const cards=catalog.flatMap(group=>group.slides.map(id=>{
  const card=projects.get('/'+id+'.html');
  if(!card || card.category!==group.title) throw Error(`Missing slide: ${id}`);
  return card;
}));
const categories=catalog.map(group=>group.title);
for(const entry of [...cards,...covers.values()]) entry.href=projectLink(entry.href);
for(const section of sections) {
  for(const link of [section,...section.querySelectorAll('a[href]')]) {
    if(link.matches('a[href]')) link.setAttribute('href',projectLink(link.getAttribute('href')));
  }
}
const counts = new Map(categories.map(name => [name, cards.filter(card => card.category === name).length]));
const deck = categories.flatMap(category => {
  const cover = covers.get(category);
  return [cover, ...cards.filter(card => card.category === category)];
});
const wrap = (index, length) => ((index % length) + length) % length;
function HomeLoader() {
  const [percent,setPercent]=useState(0);
  const [done,setDone]=useState(false);
  useEffect(()=>{
    let stopped=false, next=0, loaded=0, value=0, frame, exit;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    async function preload() {
      while(!stopped && next<cards.length) {
        const photo=new Image();
        photo.src=cards[next++].image;
        try { await photo.decode() } catch { /* Let the gallery retry on display. */ }
        loaded++;
      }
    }
    for(let i=0;i<4;i++) preload();
    const timeout=setTimeout(()=>{stopped=true;setDone(true);cancelAnimationFrame(frame)},15000);
    function tick() {
      const target=loaded*100/cards.length;
      value+=(target-value)*(reduced?1:.1);
      const shown=Math.round(value);
      setPercent(shown);
      if(shown<100) frame=requestAnimationFrame(tick);
      else {
        clearTimeout(timeout);
        exit=setTimeout(()=>setDone(true),reduced?0:1250);
      }
    }
    frame=requestAnimationFrame(tick);
    return ()=>{stopped=true;cancelAnimationFrame(frame);clearTimeout(timeout);clearTimeout(exit)};
  },[]);
  if(done) return null;
  return <div className={`home-loader${percent===100?' complete':''}`} role="progressbar" aria-label="Loading / Cargando" aria-valuenow={percent}>
    <span>{percent}%</span>
  </div>;
}

function GlassPhoto() {
  const canvas=useRef(null);
  useEffect(()=>{
    const output=canvas.current;
    let width=output.clientWidth, height=output.clientHeight;
    const observer=new ResizeObserver(()=>{
      if(width===output.clientWidth && height===output.clientHeight) return;
      width=output.clientWidth; height=output.clientHeight;
      const image=output.previousElementSibling;
      if(image?.naturalWidth && width && height) paintGlass({currentTarget:image});
    });
    observer.observe(output);
    return ()=>observer.disconnect();
  },[]);
  return <canvas ref={canvas} className="glass-photo" aria-hidden="true"/>;
}

function Slider() {
  const rail = useRef(null);
  const [filter,setFilter] = useState('');
  const slides = filter ? deck.filter(card => card.category === filter) : deck;
  const [position,setPosition] = useState(0);
  const length = slides.length;
  const stops=[0];
  slides.forEach((card,i)=>{
    const next=slides[(i+1)%length];
    stops.push(stops[i]+(next.cover ? 2.5 : 1.5));
  });
  const base=Math.floor(position), from=wrap(base,length);
  const distance=stops[from]+(position-base)*(stops[from+1]-stops[from]);
  const cycle=stops[length];
  const motion = useRef({});
  function clearPeek() {
    rail.current?.querySelector('[data-peek]')?.removeAttribute('data-peek');
  }
  function peek(event) {
    if(event.pointerType!=='mouse' || event.buttons || event.target.closest('.repo')) return;
    if(event.currentTarget.matches('.cover,[data-peek]')) return;
    clearPeek();
    const pane=event.currentTarget;
    if(!pane.classList.contains('cover')) {
      const box=pane.getBoundingClientRect();
      const filters=rail.current.previousElementSibling.getBoundingClientRect();
      const bottom=box.bottom+pane.querySelector('strong').offsetHeight+18;
      const slope=Math.tan(Math.PI/18);
      const preferred=Math.min(box.width*.58,innerWidth-box.right-12);
      const nearFilters=bottom+preferred*slope>filters.top;
      const dx=nearFilters && filters.left>innerWidth/2
        ? Math.min(preferred,filters.left-box.right-12) : preferred;
      const limit=filters.left>innerWidth/2 ? innerHeight : filters.top;
      const front=[...rail.current.querySelectorAll('.pane:not([hidden])')]
        .filter(other=>Number(other.style.zIndex)>Number(pane.style.zIndex))
        .map(other=>other.getBoundingClientRect())
        .filter(rect=>rect.top<box.bottom+60 && rect.bottom>box.bottom);
      const available=box.right+dx-Math.max(0,...front.map(rect=>rect.right))-10;
      pane.style.setProperty('--caption-width',`${Math.max(100,Math.min(box.width,available))}px`);
      pane.style.setProperty('--peek-x',`${dx}px`);
      const finalBottom=box.bottom+pane.querySelector('strong').offsetHeight+18;
      pane.style.setProperty('--peek-y',`${Math.min(0,limit-finalBottom-dx*slope)}px`);
    }
    event.currentTarget.setAttribute('data-peek','');
  }
  useEffect(()=>{
    window.addEventListener('blur',clearPeek);
    return ()=>window.removeEventListener('blur',clearPeek);
  },[]);
  const active = wrap(Math.round(position),length);
  const move = delta => motion.current.step?.(delta);
  useEffect(()=>{
    const el = rail.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let drag, moved=false, frame=0, last=0, settle, target=0, current=0;
    const home=el.closest('.showcase');
    let opening=null;
    function restore() {
      if(!opening) return;
      clearTimeout(opening.recovery);
      opening.animation.cancel();
      opening.hint.remove();
      opening.pane.removeAttribute('data-opening');
      home.classList.remove('opening');
      home.inert=false;
      opening=null;
      clearPeek();
    }
    function openProject(event) {
      if(moved && event.detail) { event.preventDefault(); return }
      const link=event.target.closest('.sheet > a:first-child');
      if(!link || event.defaultPrevented || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || reduced.matches) return;
      event.preventDefault();
      if(opening) return;
      const pane=link.closest('.pane');
      const sheet=link.getBoundingClientRect(), deckBox=el.getBoundingClientRect();
      const x=sheet.left+sheet.width/2-innerWidth/2;
      const y=sheet.top+sheet.height/2-innerHeight/2;
      const cx=innerWidth/2-deckBox.left-deckBox.width/2;
      const cy=innerHeight/2-deckBox.top-deckBox.height/2;
      const scale=sheet.width/pane.offsetWidth;
      const destination=link.href;
      const hint=document.createElement('link');
      hint.rel='prefetch'; hint.as='document'; hint.href=destination;
      document.head.append(hint);
      clearTimeout(settle); cancelAnimationFrame(frame); frame=0; drag=null;
      pane.setAttribute('data-opening','');
      home.classList.add('opening');
      home.inert=true;
      // Match the faster travel and slower turn independently.
      const frames=Array.from({length:61},(_,i)=>{
        const t=i/60, travel=t>=2/3 ? 0 : 2**(-15*t);
        const turn=t===0 ? 1 : t===1 ? 0 : t<.5 ? 1-2**(20*t-11) : 2**(9-20*t);
        const zoom=scale*(1+.08*(1-travel));
        return {transform:`translate(-50%,-50%) translate3d(${cx+x*travel}px,${cy+y*travel}px,0) skewY(${10*turn}deg) scale(${zoom})`};
      });
      const duration=1250+220;
      frames.forEach((frame,i)=>{frame.offset=i/60*1250/duration; frame.opacity=1});
      const centered=frames.at(-1);
      centered.easing='cubic-bezier(.32,0,.68,1)';
      frames.push({offset:1,transform:`translate(-50%,-50%) translate3d(${cx}px,${cy}px,0) skewY(0deg) scale(${scale*1.52})`,opacity:0});
      const animation=pane.animate(frames,{duration,fill:'forwards'});
      opening={animation,pane,hint};
      animation.onfinish=()=>{
        if(opening?.animation!==animation) return;
        opening.recovery=setTimeout(restore,1000);
        location.assign(destination);
      };
    }
    window.addEventListener('pageshow',restore);
    function animate(now) {
      const dt = Math.min(50, Math.max(1,now-last));
      last=now;
      current += (target-current)*(1-Math.exp(-dt/(drag?40:135)));
      if (Math.abs(target-current)<.001) current=target;
      setPosition(current);
      frame=current===target ? 0 : requestAnimationFrame(animate);
    }
    function glide(value) {
      if (length<2) return;
      clearPeek();
      target=value;
      if(reduced.matches){current=target; setPosition(Math.round(target)); return}
      if(!frame){last=performance.now(); frame=requestAnimationFrame(animate)}
    }
    motion.current.step = delta => {clearTimeout(settle); glide(Math.round(target)+delta)};
    motion.current.reset = () => {clearTimeout(settle); target=current=0; setPosition(0)};
    function wheel(event) {
      if (event.ctrlKey || drag || length<2) return;
      const delta = Math.abs(event.deltaX)>Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (!delta) return;
      event.preventDefault();
      clearTimeout(settle);
      const units = event.deltaMode ? delta/3 : delta/100;
      glide(target + Math.max(-2,Math.min(2,units)));
      settle=setTimeout(()=>glide(Math.round(target)),120);
    }
    el.addEventListener('wheel',wheel,{passive:false});
    el.onpointerdown=e=>{
      moved=false;
      if(length<2 || !e.isPrimary || e.button!==0 || !e.target.closest('.pane') || e.target.closest('.repo,.cover-extra')) return;
      clearTimeout(settle);
      drag={x:e.clientX,y:e.clientY,id:e.pointerId,start:current,time:e.timeStamp,speed:0};
    };
    el.onpointermove=e=>{
      if(!drag || drag.id!==e.pointerId) return;
      const dx=drag.x-e.clientX, dy=e.clientY-drag.y;
      if(!moved && Math.hypot(dx,dy)<6) return;
      if(!moved){moved=true; el.setPointerCapture(e.pointerId); el.classList.add('dragging')}
      const value=drag.start+(dx+dy)/Math.max(100,Math.min(190,innerWidth*.15));
      drag.speed=(value-target)/Math.max(12,e.timeStamp-drag.time);
      drag.time=e.timeStamp; glide(value);
    };
    el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
      if(!drag || drag.id!==e.pointerId) return;
      // Touch capture moves from the pressed link to the deck on the first drag.
      if(e.type==='lostpointercapture' && e.target!==el) return;
      const inertia=moved && e.type==='pointerup' && e.timeStamp-drag.time<80 && !reduced.matches ? drag.speed*95 : 0;
      drag=null; el.classList.remove('dragging');
      glide(Math.round(target+Math.max(-2,Math.min(2,inertia))));
    };
    el.onclick=openProject;
    return ()=>{
      window.removeEventListener('pageshow',restore);
      restore();
      cancelAnimationFrame(frame); clearTimeout(settle); el.classList.remove('dragging');
      el.removeEventListener('wheel',wheel);
      el.onpointerdown=el.onpointermove=el.onpointerup=el.onpointercancel=el.onlostpointercapture=el.onclick=null;
    };
  },[filter,length]);
  return <>
    <div className="category-filters" role="group" aria-label="Categories / Categorías">
      {['', ...categories].map(name => <button key={name} type="button" aria-pressed={filter===name}
        onClick={()=>{clearPeek();motion.current.reset();setFilter(name);}}>
        {name || <><span lang="en">All</span><span lang="es">Todos</span></>}
        <sup>{name ? counts.get(name) : cards.length}</sup>
      </button>)}
    </div>
    <div className="deck" ref={rail} role="region" aria-label="Projects / Proyectos" tabIndex={0} onKeyDown={e=>{
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault(); move(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1);
      }
    }}>
      {deck.map(card=>{
        const index=slides.indexOf(card);
        const offset=index<0 ? 0 : wrap(stops[index]-distance+cycle/2,cycle)-cycle/2;
        const visible=index>=0 && Math.abs(offset)<=10;
        const selected=index===active;
        return <div key={card.cover ? `cover:${card.category}` : card.href} hidden={!visible} className={`pane${card.cover?' cover':''}${selected?' current':''}`}
          onPointerLeave={clearPeek} onPointerCancel={clearPeek}
          onPointerMove={peek}
          style={{'--i':offset,zIndex:100-Math.round(offset*10)}}>
        <div className="sheet">
        <a draggable={false} tabIndex={selected?0:-1} href={card.href}>
          {!card.cover && <>
            <img draggable={false} src={visible?card.image:undefined} alt="" onLoad={paintGlass}/>
            {visible && <GlassPhoto/>}
          </>}
          <strong>{card.title}</strong>
          {card.cover && <>
            <span className="cover-action">{bilingual(card.action)}</span>
          </>}
        </a>
        {card.extra && <a className="cover-extra" draggable={false} href={card.extra.href}>{bilingual(card.extra.label)}</a>}
        {card.cover && card.repo && (
        <a className="repo" href={card.repo} aria-label={`${card.title} · GitHub`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.14c-3.21.7-3.89-1.36-3.89-1.36-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.69.42.36.79 1.06.79 2.14v3.18c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z"/></svg></a>
        )}
        </div>
      </div>})}
    </div>
  </>;
}
function Projects() {
  const [work,more,art]=sections;
  const [lunar,darpa,ue4]=more.querySelectorAll('.more-card');
  const grid=work.querySelector('.grid').cloneNode(true);
  grid.querySelectorAll('.copy > p:not(.label)').forEach(paragraph=>paragraph.remove());
  const additions=[
    {entry:art, label:'3D · Stylized', id:'stylized-art'},
    {entry:lunar, label:lunar.querySelector('p').textContent, id:'more-projects'},
    {entry:darpa, label:'Unreal Engine 4'},
    {entry:ue4, label:'Unreal Engine 4 · CARLA'}
  ];
  return <main><section className="wrap section" id="work">
    {fragment==='work' && parse(work.querySelector('.work-heading').outerHTML)}
    <div className="grid">
    {parse(grid.innerHTML)}
    {additions.map(({entry,label,id})=>{
      const href=projectHref(entry);
      const title=entry.querySelector('h2,h3').textContent;
      const examples=cards.filter(card=>covers.get(card.category)?.href===href && card.href!==href).slice(0,3);
      const image=entry.querySelector('img');
      return <article key={href} id={id}>
        <a href={href}><img src={image.getAttribute('src')} alt={image.alt || title} loading="lazy"/></a>
        <div className="copy">
          <p className="label">{label}</p>
          <h3><a href={href}>{title}</a></h3>
          <div className="project-links">
            {entry===art ? <a href={href}>{art.querySelector('span').textContent}</a> : parse(entry.querySelector('.project-links').innerHTML)}
          </div>
          {examples.length>0 && <div className="detail">{examples.map(card=>
            <a key={card.href} href={card.href}><img src={card.image} alt="" loading="lazy"/><span>{card.title} →</span></a>
          )}</div>}
        </div>
      </article>;
    })}
  </div></section></main>;
}
function Content() {
  if(path==='/projects') return <Projects/>;
  if(path==='/about') return <main>{parse(original.getElementById('about').outerHTML)}</main>;
  return <><HomeLoader/><Slider/><div className="signature"><h1><a href="/Rodrigo_Molina_Villarias_CV.pdf" download>Rodrigo Molina Villarías</a></h1><p>Technical / Environment Artist</p>
    <div className="intro-note">{parse(original.querySelector('#work > .work-summary').innerHTML)}</div>
  </div></>;
}
function Portfolio() {
  React.useLayoutEffect(()=>{ document.getElementById('static-portfolio')?.remove() },[]);
  useEffect(()=>{
    import('../language.js');
    if(path==='/projects'){ import('../examples.js'); import('../artwork-reveal.js'); }
    if(fragment) document.getElementById(fragment)?.scrollIntoView();
  },[]);
  return <div className={path?'portfolio-page':'showcase'}><Navigation path={path}/><Content/></div>;
}
createRoot(document.getElementById('root')).render(<Portfolio/>);
