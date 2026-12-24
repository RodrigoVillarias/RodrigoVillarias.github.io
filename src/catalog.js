import catalog from './slider.json';
export {catalog};
export const routes = new Map();
for(const group of catalog) {
  const {path, albums, slides, slugs={}}=group;
  const children=new Map(Object.entries(group.galleries ?? {}).flatMap(([parent,ids])=>
    ids.map(id=>[id,`${parent}/${id}`])));
  for(const id of new Set([...albums,...slides,...children.keys()])) {
    const url=id===albums[0] ? path : `${path}/${children.get(id) ?? slugs[id] ?? id}`;
    if(routes.has(id+'.html') || [...routes.values()].includes(url)) throw Error(`Duplicate route: ${url}`);
    routes.set(id+'.html',url);
  }
}

export function projectLink(href) {
  const [,file,suffix]=href.match(/^(?:\.\/|\/)?([^?#/]+\.html)(.*)$/) ?? [];
  if(file==='index.html' && suffix.startsWith('#')) {
    const section=suffix==='#contact' || suffix==='#about' ? '/about' : '/projects';
    return section+suffix;
  }
  return routes.has(file) ? routes.get(file)+suffix : href;
}
