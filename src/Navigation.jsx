import React from 'react';

export default function Navigation({path}) {
  return <nav className="mast" aria-label="Main navigation">
    <a href="/home" aria-current={!path?'page':undefined}>Home</a>
    <a href="/projects" aria-current={path==='/projects'?'page':path==='detail'?'location':undefined}><span lang="en">projects</span><span lang="es">proyectos</span></a>
    <a href="/about" aria-current={path==='/about'?'page':undefined}><span lang="en">about</span><span lang="es">perfil</span></a>
    <button id="locale" className="language-toggle" role="switch" aria-label="English / Español"><b>EN</b> / <b>ES</b></button>
  </nav>;
}
