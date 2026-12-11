/* Islands of Knowledge: original capybara, rendered from lit 3D surface meshes. */
(() => {
  'use strict';
  const TAU = 2 * Math.PI, STEPS = 16, RINGS = 10;
  const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const trig = Array.from({length: STEPS}, (_, i) => [Math.cos(i * TAU / STEPS), Math.sin(i * TAU / STEPS)]);
  const lat = Array.from({length: RINGS + 1}, (_, i) => [Math.sin(i * Math.PI / RINGS), Math.cos(i * Math.PI / RINGS)]);
  const trigSmall=trig.filter((_,i)=>i%2===0), latSmall=lat.filter((_,i)=>i%2===0);
  const rgba = (rgb, light) => 'rgb(' + rgb.map(x => Math.max(0, Math.min(255, Math.round(x * light)))).join(',') + ')';
  function mount(canvas, options = {}) {
    const ctx = canvas?.getContext?.('2d', {alpha: true});
    if (!ctx) return null;
    const state = {...options};
    const palette = {
      coral: [217, 94, 105], pink: [224, 122, 169], red: [208, 69, 82],
      purple: [143, 105, 192], lilac: [174, 140, 222], violet: [143, 105, 192],
      blue: [86, 144, 203], aqua: [70, 167, 166], teal: [62, 157, 152], mint: [112, 188, 154],
      green: [106, 155, 101], yellow: [239, 176, 86], gold: [228, 168, 72],
      white: [252, 239, 224], black: [66, 52, 74], brown: [146, 89, 63]
    };
    let zoom = options.initialZoom || 1, yaw = -.32, liftY = 0, motion = null, pointer = null, frame = 0, gone = false, gesture = null;
    let box = {w: 0, h: 0, dpr: 1};
    const now = () => performance.now();
    const enabled = v => Boolean(v && v !== 'none' && v !== 'off' && v !== 'нет');
    function swatch(v, fallback) {
      const value = typeof v === 'object' && v ? (v.color || v.id) : v;
      if (typeof value === 'string') {
        if (/^#[0-9a-f]{6}$/i.test(value)) return [1,3,5].map(i => parseInt(value.slice(i,i+2),16));
        const known = Object.keys(palette).find(x => new RegExp('(^|[-_ ])' + x + '($|[-_ ])','i').test(value));
        if (known) return palette[known];
      }
      return palette[fallback];
    }
    function shape(parts, x,y,z, rx,ry,rz, color) { parts.push({x,y,z,rx,ry,rz,color}); }
    function build() {
      const b=[], add=(...p)=>shape(b,...p);
      const body=[182,121,82], warm=[202,143,101], feet=[135,84,56], deep=[130,77,58], creme=[227,173,123];
      add(0,-.34,0,.50,.60,.34,body);
      add(0,-.39,.19,.39,.45,.22,creme);
      for (const x of [-.25,.25]) {
        add(x,-.86,-.01,.17,.26,.16,body);
        add(x,-1.033,.08,.186,.105,.242,feet);
      }
      for (const x of [-.48,.48]) add(x,-.34,.02,.139,.33,.146,warm);
      add(0,.36,0,.65,.55,.45,warm);
      for (const x of [-.438,.438]) {
        add(x,.80,.03,.142,.166,.125,deep);
        add(x,.81,.116,.087,.099,.060,[182,111,91]);
      }
      add(0,.208,.354,.435,.263,.259,[150,95,67]);
      add(0,.31,.568,.202,.105,.074,[92,57,50]);
      for (const x of [-.065,.065]) add(x,.32,.636,.025,.015,.010,[53,33,30]);
      const happy = /play|pat|dance|tickle|wave/.test(state.mood || '');
      const sleepy = state.mood === 'nap';
      for (const x of [-.348,.348]) {
        add(x,.47,.364,.054,sleepy || happy?.022:.064,.045,[45,29,29]);
        if (!sleepy && !happy) add(x-.013,.493,.400,.015,.016,.014,[255,242,216]);
        add(x*1.35,.28,.333,.086,.038,.054,happy?[224,132,112]:[207,130,104]);
      }
      for (const x of [-.057,0,.057]) add(x,.126+Math.abs(x)*(happy?.46:.16),.596,.037,.015,.019,[88,49,41]);
      if (enabled(state.hat)) {
        const type=String(state.hat.id || state.hat), color=swatch(state.hat,'purple');
        if (/crown/i.test(type)) {
          add(0,.79,.045,.392,.087,.29,color);
          for (const x of [-.28,0,.28]) add(x,.88,.15,.077,x===0?.16:.12,.080,color);
        } else if (/bow/i.test(type)) {
          add(.42,.82,.227,.05,.052,.05,[241,148,187]);
          for (const x of [.31,.53]) add(x,.84,.223,.096,.074,.057,color);
        } else {
          add(0,.777,.020,.50,.084,.379,color);
          add(0,.85,.018,.408,.193,.326,color);
          add(0,1.043,.006,.093,.086,.082,[243,161,196]);
        }
      }
      if (enabled(state.glasses)) {
        const ring=swatch(state.glasses,'black');
        if(state.glasses.quest)for(const x of [-.47,.47]){
          add(x,.59,.445,.025,.064,.018,[255,224,122]);add(x,.59,.447,.050,.021,.020,[255,224,122]);
        }
        add(0,.478,.422,.233,.015,.023,ring);
        for (const cx of [-.348,.348]) for(let n=0;n<12;n++){
          const a=n/12*TAU;
          add(cx+.114*Math.cos(a),.47+.103*Math.sin(a),.431,.032,.029,.019,ring);
        }
      }
      if (enabled(state.vest)) {
        const color=swatch(state.vest,'mint');
        add(0,-.41,.003,.508,.433,.327,color);
        add(0,-.397,.235,.35,.349,.113,color);
        for (const y of [-.36,-.53])add(0,y,.345,.04,.04,.022,[249,201,118]);
      }
      if (enabled(state.scarf)) {
        const color=swatch(state.scarf,'coral');
        add(0,-.073,.073,.491,.106,.303,color);
        add(.211,-.141,.336,.121,.115,.088,color);
        add(.261,-.294,.359,.082,.23,.060,color);
      }
      if (enabled(state.watch)) {
        add(.481,-.497,.021,.134,.059,.137,swatch(state.watch,'teal'));
        add(.497,-.497,.145,.090,.08,.032,[218,175,91]);
        add(.497,-.497,.174,.063,.058,.028,creme);
      }
      return b;
    }
    let mesh = build(), snack=null;
    const colors={apple:[218,85,86],berry:[183,72,120],carrot:[236,138,63],pear:[161,181,88],biscuit:[188,127,79],cheese:[247,182,63],meat:[171,87,70],cake:[249,161,186]};
    function draw() {
      if (gone) return;
      const w=box.w, h=box.h;
      if (w<=1 || h<=1) return;
      const c=Math.cos(yaw), s=Math.sin(yaw), lift=.27, level=.963;
      const unit=Math.min(w/2.55,h/2.60)*zoom, cx=w*.5, cy=h*.56;
      function view(x,y,z) {
        const ahead=z*c-x*s;
        return [x*c+z*s,(y+liftY)*level-ahead*lift,ahead*level+(y+liftY)*lift];
      }
      function point(v) {
        const persp=5.8/(5.8-v[2]);
        return [cx+v[0]*unit*persp,cy-v[1]*unit*persp];
      }
      ctx.setTransform(box.dpr,0,0,box.dpr,0,0);
      ctx.clearRect(0,0,w,h);
      if (typeof ctx.createRadialGradient==='function') {
        ctx.save();
        ctx.translate(cx,cy+unit*.96);
        ctx.scale(1,.24);
        const shadow=ctx.createRadialGradient(0,0,0,0,0,unit*.82);
        shadow.addColorStop(0,'rgba(56,30,54,.27)');
        shadow.addColorStop(.56,'rgba(56,30,54,.13)');
        shadow.addColorStop(1,'rgba(56,30,54,0)');
        ctx.fillStyle=shadow;
        ctx.fillRect(-unit*.82,-unit*.82,unit*1.64,unit*1.64);
        ctx.restore();
      }
      const faces=[];
      const shown=snack ? mesh.concat([{x:.44,y:-.12,z:.39,rx:.15,ry:.11,rz:.10,color:snack.color}]) : mesh;
      for(const m of shown) {
        const center=view(m.x,m.y,m.z);
        const small=Math.max(m.rx,m.ry,m.rz)<.25, t=small?trigSmall:trig, l=small?latSmall:lat;
        const points=l.map(([radius,ny])=>t.map(([nx,nz])=>{
          const v=view(m.x+radius*nx*m.rx,m.y+ny*m.ry,m.z+radius*nz*m.rz);
          return {v,p:point(v)};
        }));
        for(let i=0;i<l.length-1;i++) for(let j=0;j<t.length;j++){
          const k=(j+1)%t.length;
          const q=[points[i][j],points[i+1][j],points[i+1][k],points[i][k]];
          let n = [0,0,0];
          for(const p of q) for(let a=0;a<3;a++) n[a]+=p.v[a]/4;
          const dx=n[0]-center[0],dy=n[1]-center[1],dz=n[2]-center[2];
          // Surface normal in ellipsoid coordinates, then transform to camera space.
          const yy=dy*level+dz*lift, aa=dz*level-dy*lift;
          const normal=view((dx*c-aa*s)/(m.rx*m.rx),yy/(m.ry*m.ry)-liftY,(dx*s+aa*c)/(m.rz*m.rz));
          const norm=Math.hypot(...normal)||1;
          const towards=(-n[0]*normal[0]-n[1]*normal[1]+(5.8-n[2])*normal[2])/norm;
          if(towards<0)continue;
          const light=Math.max(0,(-.42*normal[0]+.66*normal[1]+.62*normal[2])/norm);
          const yFactor=.77+Math.min(.10,Math.max(0,(center[1]+.95)*.06));
          faces.push({p:q.map(x=>x.p),z:n[2],shade:rgba(m.color,yFactor+light*.32)});
        }
      }
      faces.sort((a,b)=>a.z-b.z);
      ctx.lineJoin='round';
      ctx.lineWidth=.53;
      for(const {p,shade} of faces) {
        ctx.beginPath();ctx.moveTo(...p[0]);for(let k=1;k<p.length;k++)ctx.lineTo(...p[k]);
        ctx.closePath();ctx.fillStyle=shade;ctx.strokeStyle=shade;ctx.fill();ctx.stroke();
      }
    }
    const raf = window.requestAnimationFrame.bind(window);
    const caf = window.cancelAnimationFrame.bind(window);
    function queue(){if(!gone&&!frame)frame=raf(tick);}
    function tick(t){
      frame=0;
      if(motion){
        const p=Math.min(1,(t-motion.t)/motion.duration);
        yaw=motion.start+motion.distance*(1-Math.pow(1-p,3));
        liftY=Math.sin(Math.PI*p)*motion.lift;
        if(p===1){liftY=0;yaw%=TAU;motion=null;}
      }
      if(snack&&t>=snack.end)snack=null;
      draw();
      if(motion||snack)queue();
    }
    function animate(distance,lift,duration) {
      if(options.reducedMotion||reduce()){yaw+=distance?Math.PI/3:0;queue();return;}
      motion={t:now(),start:yaw,distance,lift,duration};queue();
    }
    function spin(){animate(TAU,.04,900);}
    function react(kind,options={}){
      if(kind==='feed'){snack={color:colors[options.food]||colors.apple,end:now()+480};queue();return;}
      if(kind==='nap'||kind==='equip'||kind==='pat'){queue();return;}
      animate(kind==='dance'?Math.PI*2:0,kind==='wave'?.07:.18,460);
    }
    function setZoom(v){
      zoom=Math.max(.9,Math.min(1.65,Number(v)||1));
      queue();
      if(options.onZoom) options.onZoom(zoom);
    }
    function resize() {
      const rect=canvas.getBoundingClientRect();
      const w=Math.round(rect.width),h=Math.round(rect.height),dpr=Math.min(1.5,window.devicePixelRatio||1,680/Math.max(w,h));
      if(w<=1||h<=1)return;
      if(w===box.w&&h===box.h&&dpr===box.dpr)return;
      box={w,h,dpr};
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);queue();
    }
    function down(e) {
      if(pointer || (typeof e.button==='number' && e.button!==0))return;
      motion=null;liftY=0;pointer={id:e.pointerId,x:e.clientX};
      if(canvas.setPointerCapture)try{canvas.setPointerCapture(e.pointerId);}catch(err){}
    }
    function move(e) {
      if(!pointer||e.pointerId!==pointer.id||(gesture&&gesture.span))return;
      yaw=(yaw+(e.clientX-pointer.x)*.014)%TAU;pointer.x=e.clientX;queue();
    }
    function up(e) {if(pointer&&pointer.id===e.pointerId)pointer=null;}
    function touch(e) {
      const a=e.touches[0],b=e.touches[1];
      if(!a){gesture=null;return;}
      const span=b?Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY):0;
      if(e.type!=='touchmove'||!gesture||Boolean(span)!==Boolean(gesture.span)){gesture={x:a.clientX,span,zoom};motion=null;liftY=0;return;}
      if(e.cancelable)e.preventDefault();
      if(span)setZoom(gesture.zoom*span/gesture.span);
      else if(!window.PointerEvent){yaw=(yaw+(a.clientX-gesture.x)*.014)%TAU;gesture.x=a.clientX;queue();}
    }
    function key(e) {
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();motion=null;liftY=0;yaw+=(e.key==='ArrowRight'?1:-1)*Math.PI/10;queue();}
      else if(e.key==='+'||e.key==='='||e.key==='-'||e.key==='0'){e.preventDefault();setZoom(e.key==='0'?1:zoom+(e.key==='-'?-.15:.15));}
      else if(e.key==='Enter'||e.key===' '){e.preventDefault();spin();}
    }
    const events=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['lostpointercapture',up],['keydown',key],['touchstart',touch],['touchmove',touch],['touchend',touch],['touchcancel',touch]];
    for(const [name,fn] of events)canvas.addEventListener(name,fn,name==='touchmove'?{passive:false}:false);
    const oldTouch=canvas.style.touchAction;
    canvas.style.touchAction='none';
    canvas.tabIndex=0;
    canvas.setAttribute('aria-label','Плюша. Проведи пальцем или нажми стрелки, чтобы повернуть.');
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
    if(observer)observer.observe(canvas);
    window.addEventListener('resize',resize);
    resize();
    function setState(next) {
      if(gone||!next||typeof next!=='object')return;
      Object.assign(state,next);mesh=build();resize();queue();
    }
    function destroy() {
      if(gone)return;
      gone=true;if(frame)caf(frame);pointer=null;gesture=null;
      for(const [name,fn] of events)canvas.removeEventListener(name,fn);
      if(observer)observer.disconnect();
      window.removeEventListener('resize',resize);
      canvas.style.touchAction=oldTouch;
    }
    return {setState,setZoom,spin,react,destroy};
  }
  window.IslandsPetLite={mount};
})();
