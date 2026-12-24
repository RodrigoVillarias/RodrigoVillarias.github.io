import Navigation from './Navigation.jsx';
import {projectLink} from './catalog.js';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import parse, {domToReact, attributesToProps} from 'html-react-parser';

function PageContent({node}) {
  const Tag = node.name;
  return <Tag {...attributesToProps(node.attribs)}>{domToReact(node.children)}</Tag>;
}

export function renderPage(html, project=false) {
  if(project) {
    html=html.replace('<head>','<head><base href="/"><link rel="stylesheet" href="/src/showcase.css">')
      .replace(/<button class="language-toggle"[\s\S]*?<\/button>/g,'')
      .replace(/href="([^"]+\.html(?:[?#][^"]*)?)"/g,(_,href)=>`href="${projectLink(href)}"`);
  }
  const home = html.includes('class="showcase"');
  const scripts = [];
  const template = html.replace(/<script src="([^"]+)" defer><\/script>/g, (_, src) => {
    if (!['hero.js','rail.js'].includes(src)) scripts.push(src);
    return '';
  });
  return template.replace(/(<body[^>]*>)([\s\S]*?)<\/body>/i, (_, start, body) => {
    const content = parse(body, {replace(node) {
      if (node.attribs?.class === 'showcase') return <div id="showcase-root"/>;
      if (home && node.attribs?.class === 'hero') return <></>;
      if (['main','header','footer'].includes(node.name)) return <PageContent node={node}/>;
    }});
    if(project && !scripts.some(src=>src.startsWith('language.js'))) scripts.push('language.js');
    const markup = renderToStaticMarkup(<>{project && <div id="root" className="project-mast"><Navigation path="detail"/></div>}{content}</>);
    const legacy = scripts.map(src => `<script defer src="${src}" vite-ignore></script>`).join('');
    const entry = home ? '<script type="module" src="/src/Showcase.jsx"></script>' : '';
    return start + markup + legacy + entry + '</body>';
  });
}
