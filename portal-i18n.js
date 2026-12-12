(() => {
  'use strict';
function cleanPortalVideoDescription(s){
  if(!s) return '';
  let t=s.replace(/\r/g,'').replace(/\u00A0/g,' ').replace(/[\u200B-\u200D\uFEFF]/g,'').normalize('NFKC');
  const hard=/(▬{2,}|─{3,}|—{3,}|━{3,}|═{3,}|_{3,}|-{3,}|=+|\*{3,}|#{3,}|[■□▪▫◆◇●○◼◻◾◽]{3,}|[\u2500-\u259F]{3,})/u;
  const m=t.match(hard); if(m) t=t.slice(0,m.index);
  const sep=/^([^\p{L}\p{N}]{4,}|[-=_*#~•·\u25A0-\u25FF\u2500-\u259F\s]+)$/u;
  const footer=/(apoya(nos)?|apoyá|sígueme|redes|contacto|patreon|ko-?fi|discord|instagram|twitter|twitch|facebook|instant-?gaming|amazon|suscríbete|subscribe)/i;
  const out=[];
  for(const raw of t.split('\n')){
    const line=raw.trim(); if(!line) continue;
    if(sep.test(line)||footer.test(line)) break;
    if(/^https?:\/\//i.test(line)) continue;
    out.push(line); if(out.join(' ').length>1200) break;
  }
  return out.join('\n').trim();
}
  const supported=['es','en','pt','fr'], locales={es:'es-PE',en:'en-US',pt:'pt-BR',fr:'fr-FR'};
  const names={es:'Español',en:'English (United States)',pt:'Português (Brasil)',fr:'Français'};
  const normalize=s=>String(s||'').replace(/\s+/g,' ').trim();
  let lang='es',dictionary={},originals=new WeakMap(),attributeOriginals=new WeakMap(),pending=false;
  try {
    const query=new URL(location.href).searchParams.get('lang');
    lang=supported.includes(query)?query:localStorage.getItem('portal-language');
    if(!supported.includes(lang))lang=(navigator.languages||[navigator.language]).map(x=>x.toLowerCase().split('-')[0]).find(x=>supported.includes(x))||'es';
    if(supported.includes(query))localStorage.setItem('portal-language',lang);
  } catch {lang=(navigator.language||'es').split('-')[0];if(!supported.includes(lang))lang='es';}
  function t(text){
    const key=normalize(text);if(lang==='es')return text;if(dictionary[key])return dictionary[key];
    for(const [prefix,labels] of Object.entries({'Ver reseña: ':{en:'Watch review: ',pt:'Ver análise: ',fr:'Voir le test : '},'Reproducir ':{en:'Play ',pt:'Reproduzir ',fr:'Lire '},'Abrir ':{en:'Open ',pt:'Abrir ',fr:'Ouvrir '}}))if(key.startsWith(prefix)){const rest=key.slice(prefix.length);return labels[lang]+(dictionary[rest]||rest);}
    if(key.endsWith(' — El Portal Gamer')){const title=key.slice(0,-17);return (dictionary[title]||title)+' — El Portal Gamer';}
    const page=key.match(/^Página (\d+) de (\d+)$/);if(page)return {en:`Page ${page[1]} of ${page[2]}`,pt:`Página ${page[1]} de ${page[2]}`,fr:`Page ${page[1]} sur ${page[2]}`}[lang];
    const count=key.match(/^(\d+) noticia(s)?$/);if(count)return count[1]+' '+{en:'news '+(count[2]?'articles':'article'),pt:count[2]?'notícias':'notícia',fr:count[2]?'actualités':'actualité'}[lang];
    return text;
  }
  window.PortalI18n={get language(){return lang;},get locale(){return locales[lang];},t,cleanDescription:cleanPortalVideoDescription};
  function translateNode(node){
    if(!node.parentElement||node.parentElement.closest('script,style,svg,[data-no-translate]'))return;
    let record=originals.get(node);
    if(!record||node.nodeValue!==record.rendered)record={source:node.nodeValue,rendered:node.nodeValue};
    const value=t(record.source);
    if(node.nodeValue!==value)node.nodeValue=value;
    record.rendered=value;originals.set(node,record);
  }
  const manual={en:{'UNA PARTIDA':'ONE MORE','MÁS.':'GAME.','Una partida':'One more','más.':'game.','OTRA':'ANOTHER','FORMA':'WAY','DE JUGAR':'TO PLAY','Reseñas':'Reviews'},pt:{'UNA PARTIDA':'MAIS UMA','MÁS.':'PARTIDA.','Una partida':'Mais uma','más.':'partida.','OTRA':'OUTRA','FORMA':'FORMA','DE JUGAR':'DE JOGAR','Reseñas':'Análises'},fr:{'UNA PARTIDA':'UNE PARTIE','MÁS.':'DE PLUS.','Una partida':'Une partie','más.':'de plus.','OTRA':'UNE AUTRE','FORMA':'FAÇON','DE JUGAR':'DE JOUER','Reseñas':'Tests'}};
  function apply(){
    Object.assign(dictionary,manual[lang]||{}, {'EL PORTAL':'EL PORTAL','GAMER.':'GAMER.','El Portal Gamer':'El Portal Gamer'});
    pending=false;document.documentElement.lang=locales[lang];
    const walker=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
    while(walker.nextNode())translateNode(walker.currentNode);
    for(const el of document.querySelectorAll('[placeholder],[aria-label],[title],img[alt]')){
      if(el.closest('[data-no-translate],svg'))continue;
      let records=attributeOriginals.get(el)||{};
      for(const attr of ['placeholder','aria-label','title','alt']){
        if(!el.hasAttribute(attr))continue;
        let r=records[attr],current=el.getAttribute(attr);
        if(!r||r.rendered!==current)r={source:current,rendered:current};
        const value=t(r.source);if(value!==current)el.setAttribute(attr,value);
        records[attr]={source:r.source,rendered:value};
      }attributeOriginals.set(el,records);
    }
    for(const a of document.querySelectorAll('a[href]')){
      if(a.closest('.portal-languages'))continue;
      const raw=a.getAttribute('href');if(!raw||raw.startsWith('#'))continue;
      try{const u=new URL(raw,location.href);if(u.origin===location.origin&&(/\.html$/.test(u.pathname)||u.pathname.endsWith('/'))){u.searchParams.set('lang',lang);if(a.href!==u.href)a.href=u.href;}}catch{}
    }
    document.querySelectorAll('.portal-languages a').forEach(a=>{if(a.dataset.lang===lang)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(apply);}}
  async function setLanguage(next,persist=true){
    lang=next;if(persist)try{localStorage.setItem('portal-language',lang);}catch{}
    const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(null,'',u);
    dictionary={};
    if(lang!=='es'){
      try{const cached=JSON.parse(sessionStorage.getItem('portal-i18n-'+lang)||'null');if(cached)dictionary=cached;}catch{}
      try{const r=await fetch('translations/'+lang+'.json');if(r.ok){const values=await r.json();if(lang!==next)return;Object.assign(dictionary,values);}}catch{}
      apply();
      try{const r=await fetch('https://portal-noticias.soypaulangel.workers.dev/i18n?lang='+lang);if(r.ok){const data=await r.json();if(lang!==next)return;Object.assign(dictionary,data.dictionary||{});try{sessionStorage.setItem('portal-i18n-'+lang,JSON.stringify(dictionary));}catch{}}}catch{}
    }
    apply();window.dispatchEvent(new CustomEvent('portal:language',{detail:{language:lang}}));
  }
  function init(){
    const flags=document.createElement('nav');flags.className='portal-languages';flags.dataset.noTranslate='';flags.setAttribute('aria-label','Language / Idioma');
    for(const code of supported){const a=document.createElement('a');const u=new URL(location.href);u.searchParams.set('lang',code);a.href=u;a.dataset.lang=code;a.lang=locales[code];a.title=names[code];a.setAttribute('aria-label',names[code]);const img=document.createElement('img');img.src='flag-'+code+'.svg';img.alt=names[code];img.width=28;img.height=19;a.append(img);a.onclick=e=>{e.preventDefault();setLanguage(code);};flags.append(a);}
    const nav=document.querySelector('.site-header .nav');if(nav)nav.append(flags);
    new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
    setLanguage(lang,false);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
