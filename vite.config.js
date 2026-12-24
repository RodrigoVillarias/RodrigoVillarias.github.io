import {defineConfig} from 'vite';
import {readdirSync, cpSync} from 'node:fs';
import {resolve} from 'node:path';
import {routes as projectRoutes} from './src/catalog.js';
import {renderPage} from './src/Page.jsx';

const files = readdirSync('.');
const pages = files.filter(f => f.endsWith('.html'));
const assets = files.filter(f => f === 'media' || f.endsWith('.pdf') || (f.endsWith('.js') && !['rail.js','vite.config.js'].includes(f)));
const routes = ['home','about','projects'];
assets.push('fonts/OFL.txt');
const byPath=new Map([...projectRoutes].map(([file,url])=>[url,file]));
function serveRoutes(server) {
  server.middlewares.use((req, res, next) => {
    const path = req.url.split('?')[0];
    const page=byPath.get(path.replace(/\/$/,''));
    if(page) req.url='/'+page+req.url.slice(path.length);
    if (routes.some(r => path === '/'+r || path === '/'+r+'/')) req.url = '/index.html';
    next();
  });
}
export default defineConfig({
  base: '/', appType: 'mpa', publicDir: false,
  build: {rollupOptions: {input: pages.map(f => resolve(f))}},
  plugins: [{
    name: 'portfolio-pages',
    configureServer: serveRoutes,
    configurePreviewServer: serveRoutes,
    transformIndexHtml: {order: 'pre', handler(html,ctx) {
      // Let Vite version CSS instead of caching the legacy ?v= URL indefinitely.
      html = html.replace(/href="style\.css\?v=[^"]+"/g, 'href="style.css"');
      if (!html.includes('class="showcase"')) return renderPage(html,projectRoutes.has(ctx.path.slice(1)));
      const about = html.match(/<section\b[^>]*\bid="about"[^>]*>[\s\S]*?<\/section>/)?.[0];
      if (!about) this.error('Missing source About section');
      const fallback = `<main id="static-portfolio" class="wrap section">
        <h1>Rodrigo Molina Villarías</h1><p>Technical / Environment Artist</p>
        <nav><a href="/home/">Home</a> · <a href="/projects/">Projects</a> · <a href="/about/#about">About</a> · <a href="/about/#contact">Contact</a></nav>
        ${about}
        <section id="work"><h2>Selected work</h2>
          <a href="https://www.artstation.com/rodrigovillarias">View portfolio on ArtStation ↗</a>
          <ul><li><a href="/carla/ue5/">CARLA Environments · UE5</a></li>
          <li><a href="/aerosim/">AeroSim</a></li><li><a href="/spacesim/">SpaceSim</a></li>
          <li><a href="/carla/ue5/carla-vehicles/">CARLA Vehicles</a></li>
          <li><a href="/stylized/">Stylized Art</a></li><li><a href="/lunar/">Lunar Autonomy Challenge</a></li>
          <li><a href="/darpa/">DARPA</a></li><li><a href="/carla/ue4/">CARLA Environments · UE4</a></li></ul>
        </section><a href="/Rodrigo_Molina_Villarias_CV.pdf" download>Download CV</a>
      </main>`;
      return html.replace(/<script[^>]*><\/script>/g, '')
        .replace('<head>', '<head><base href="/">')
        .replace(/<body>[\s\S]*<\/body>/, `<body>${fallback}<div id="root"></div><script type="module" src="/src/Portfolio.jsx"></script></body>`);
    }},
    generateBundle: {order: 'post', handler(_, bundle) {
      const home = bundle['index.html'];
      if (!home) this.error('Missing portfolio entry: index.html');
      if (!String(home.source).includes('href="/carla/ue5/"')) this.error('Missing static project navigation');
      for (const marker of ['id="about"','id="contact"','<h2>About me</h2>','LinkedIn']) {
        if (!String(home.source).includes(marker)) this.error(`Missing static About or Contact content: ${marker}`);
      }
      for(const [file,url] of projectRoutes) {
        if(!bundle[file]) this.error(`Missing project: ${file}`);
        this.emitFile({type:'asset',fileName:url.slice(1)+'/index.html',source:bundle[file].source});
      }
      for (const route of routes) this.emitFile({type:'asset', fileName:route+'/index.html', source:home.source});
    }},
    writeBundle({dir}) {
      for (const file of assets) cpSync(file, resolve(dir, file), {recursive:true});
    }
  }]
});
