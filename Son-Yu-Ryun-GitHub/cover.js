/* Three cover slots, independent of the project galleries.
   To swap the digital textile for a photo, set digitalArtwork to a local URL. */
(() => {
  const digitalArtwork = '';
  const intro = byId('intro'), site = byId('site'), entry = intro.querySelector('.entry');
  const film = entry.querySelector('.film'), white = entry.querySelector('.reversed');
  const mark = entry.querySelector('.nameplate'), svg = mark.querySelector('svg');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = byId('weave'), ctx = canvas.getContext('2d');
  if (digitalArtwork) {
    const replacement = new Image();
    replacement.alt = ''; replacement.src = digitalArtwork;
    replacement.onload = () => { canvas.replaceWith(replacement); fit(); };
  }
  const slots = Array.from(film.children);
  const clamp = (a, n, b) => Math.min(b, Math.max(a, n));
  let w,h,top,fh,band,slant,home,portrait,layout,frame,prev,lastPaint=0;
  let pos=0, goal=0, speed=0, lift=0, aimY=0, clock=0, phase=0, transition=null;
  let drag=null, moved=false, resetTimer, resting=true;
  let leftLimit, rightLimit;
  function fit(){
    if (intro.hidden) return;
    w=intro.clientWidth; h=intro.clientHeight;
    if(!w||!h)return;
    portrait = w<=h;
    // Keep the moving aperture clear of the fixed corner labels.
    const edges=[...entry.querySelectorAll('.edges > span')].map(n=>n.getBoundingClientRect());
    const inset=portrait||film.offsetTop>edges[0].bottom;
    leftLimit=inset?4:Math.max(edges[0].right,edges[2].right)+14;
    rightLimit=inset?w-4:Math.min(edges[1].left,edges[3].left)-14;
    top=film.offsetTop; fh=film.clientHeight;
    band=portrait ? Math.min(.424*w,fh*.48) : w*.165;
    slant=portrait?Math.min(.29*w,fh*.235):Math.min(.179*w,fh*.323);
    home=portrait ? .535 : .573;
    if(resting) pos=goal=home;
    const word=svg.firstElementChild, bounds=word.getBBox();
    const metrics=document.createElement('canvas').getContext('2d');
    const font=getComputedStyle(word);
    metrics.font=font.fontWeight+' '+font.fontSize+' '+font.fontFamily;
    const ink=metrics.measureText(word.textContent);
    const rise=ink.actualBoundingBoxAscent, drop=ink.actualBoundingBoxDescent;
    if(bounds.width>0 && rise+drop>0) svg.setAttribute('viewBox',[bounds.x,72-rise,bounds.width,rise+drop].join(' '));
    white.replaceChildren(mark.cloneNode(true));
    layout=slots.map(slot=>{
      const height=slot.clientHeight, y=slot.offsetTop;
      const width=Math.ceil(band*1.15+slant*height/fh+6);
      slot.firstElementChild.style.width=width+'px';
      return {node:slot.firstElementChild,y:(y+height*.5)/fh,height,width};
    });
    const scale=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.ceil(layout[1].width*scale);
    canvas.height=Math.ceil(layout[1].height*scale);
    lastPaint=-Infinity; draw(); wake();
  }
  // A woven surface projected onto the center image. The warp and weft
  // share the same sampled surface so the lines stay attached on folds.
  function textile(t){
    if(!ctx||!canvas.isConnected)return;
    const W=canvas.width,H=canvas.height;
    ctx.fillStyle='#070707';ctx.fillRect(0,0,W,H);
    const n=104,m=64, pts=new Float32Array((n+1)*(m+1)*2);
    let p=0;
    for(let i=0;i<=n;i++){
      const u=i/n, wave=6.8*u+t*.4+lift*.24;
      const ridge=Math.sin(wave),twist=Math.cos(5.9*u-t*.38);
      for(let j=0;j<=m;j++){
        const v=j/m, bell=Math.sin(Math.PI*v);
        const curve=.165*Math.sin(6.9*v+t*.45+ridge*1.1);
        const x=-.3+u*1.6+curve*bell+(.05+.08*twist)*Math.cos(v*4.5+wave);
        const y=-.04+v*1.1+.26*ridge+.20*twist*Math.sin(v*5.9+u*2.4+t*.32)+.1*Math.cos(wave*1.93+v*3)+lift*.06;
        pts[p++]=x*W;pts[p++]=y*H;
      }
    }
    ctx.globalCompositeOperation='lighter';
    for(let axis=0;axis<2;axis++){
      ctx.beginPath();
      const rows=axis?m:n,cols=axis?n:m;
      for(let i=0;i<=rows;i++){
        for(let j=0;j<=cols;j++){
          const k=(axis?j*(m+1)+i:i*(m+1)+j)*2;
          if(j===0)ctx.moveTo(pts[k],pts[k+1]);else ctx.lineTo(pts[k],pts[k+1]);
        }
      }
      ctx.strokeStyle=axis?'rgba(192,192,192,.67)':'rgba(148,148,148,.58)';
      ctx.lineWidth=Math.max(1,Math.min(W,H)*.00365);ctx.stroke();
    }
    ctx.globalCompositeOperation='source-over';
  }
  function polygon(x,half,dy,inset){
    const a=x+dy*.5,b=x-dy*.5;
    return 'polygon('+(a-half)+'px '+inset+'px,'+(a+half)+'px '+inset+'px,'+
        (b+half)+'px calc(100% - '+inset+'px),'+(b-half)+'px calc(100% - '+inset+'px))';
  }
  function draw(){
    if(!layout)return;
    const bias=portrait?0:clamp(-.04,speed*.7,.04);
    const skew=slant+bias*w;
    let x=pos*w;
    const half=band*(.5+Math.min(.053,Math.abs(speed)*1.35));
    const extent=half+Math.abs(skew)*.5;
    x=clamp(leftLimit+extent,x,rightLimit-extent);
    film.style.clipPath=polygon(x,half,skew,0);
    white.style.clipPath=polygon(x,half,skew,top);
    for(const s of layout){
      const center=x+skew*(.5-s.y);
      s.node.style.transform='translate3d('+(center-s.width/2)+'px,0,0)';
    }
    for(const i of [0,2])layout[i].node.style.objectPosition='50% '+(i===0?55+lift*22:5+lift*5)+'%';
    if(transition!==null){
      const u=phase*phase*(3-2*phase);
      site.style.clipPath=polygon(x,u*(w+skew),skew*h/fh,0);
      mark.style.opacity=white.style.opacity=String(1-Math.min(1,u*3));
      entry.querySelector('.edges').style.opacity=String(1-Math.min(1,u*4));
    }
  }
  function tick(now){
    frame=0;if(intro.hidden||document.hidden)return;
    const dt=clamp(.1,(now-(prev||now-16.7))/16.667,2.8);prev=now;
    if(!reduced.matches){
      clock+=dt/60;
      speed=(speed+(goal-pos)*.076*dt)*Math.pow(.63,dt);
      pos+=speed*dt;lift+=(aimY-lift)*(1-Math.pow(.91,dt));
    }
    if(now-lastPaint>=32){textile(clock);lastPaint=now;}
    if(transition!==null)phase=clamp(0,(now-transition)/780,1);
    draw();
    if(phase>=1){finish();return;}
    if(!reduced.matches||transition!==null)wake();
  }
  function wake(){if(!frame&&!intro.hidden&&!document.hidden)frame=requestAnimationFrame(tick)}
  function route(){
    const cover=!state.projectId&&(location.hash==='#cover'||(!location.hash&&!new URLSearchParams(location.search).has('category')));
    cancelAnimationFrame(frame);frame=0;transition=null;phase=0;prev=0;speed=0;
    intro.hidden=!cover;site.inert=cover;site.classList.remove('revealing');
    site.style.clipPath='';mark.style.opacity=white.style.opacity=entry.querySelector('.edges').style.opacity='';
    document.body.classList.toggle('cover-open',cover);
    if(cover){
      window.scrollTo(0,0);resting=true;aimY=lift=0;fit();
      if(location.hash==='#cover')entry.focus({preventScroll:true});
    }else if(location.hash==='#about'){
      window.scrollTo(0,0);byId('about').focus({preventScroll:true});
    }
  }
  function finish(){
    transition=null;phase=0;
    try{history.pushState(null,'','#about');route()}catch{location.hash='about'}
  }
  function reset(){resting=true;goal=home;aimY=0;entry.classList.remove('on-enter')}
  function steer(e){
    if(transition!==null||!e.isPrimary||reduced.matches)return;
    if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8)moved=true;
    if(drag&&!moved)return;
    if(e.pointerType!=='mouse'&&!drag)return;
    clearTimeout(resetTimer);
    const end=entry.querySelector('.enter').getBoundingClientRect();
    entry.classList.toggle('on-enter',e.clientX>=end.left-12&&e.clientY>=end.top-12);
    const y=clamp(0,(e.clientY-top)/fh,1);
    aimY=y*2-1;resting=false;
    const place=e.clientX/w+(y-.5)*slant/w;
    goal=portrait?clamp(.37,place,.63):clamp(.19,place,.80);
    resetTimer=setTimeout(reset,1850);
  }
  entry.addEventListener('pointermove',steer);
  entry.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY};moved=false;
    entry.setPointerCapture(e.pointerId);
  });
  entry.addEventListener('pointerleave',()=>{if(!drag)reset()});
  entry.addEventListener('pointerup',()=>{drag=null});
  entry.addEventListener('pointercancel',()=>{drag=null;moved=false;reset()});
  entry.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
    e.preventDefault();
    if(moved&&e.detail){moved=false;return}
    if(transition!==null)return;
    if(reduced.matches){finish();return}
    window.scrollTo(0,0);clearTimeout(resetTimer);goal=pos;speed=0;
    transition=performance.now();site.classList.add('revealing');draw();wake();
  });
  window.addEventListener('resize',fit);
  window.addEventListener('hashchange',route);window.addEventListener('popstate',route);
  document.addEventListener('visibilitychange',()=>{prev=0;wake()});
  reduced.addEventListener('change',()=>{reset();pos=home;speed=lift=0;fit()});
  document.fonts.ready.then(fit);route();
})();
