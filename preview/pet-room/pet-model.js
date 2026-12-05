/* Islands of Knowledge: original capybara, rendered from lit 3D surface meshes. */
(() => {
  'use strict';
  const TAU = 2 * Math.PI, STEPS = 24, RINGS = 14;
  const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const trig = Array.from({length: STEPS}, (_, i) => [Math.cos(i * TAU / STEPS), Math.sin(i * TAU / STEPS)]);
  const lat = Array.from({length: RINGS + 1}, (_, i) => [Math.sin(i * Math.PI / RINGS), Math.cos(i * Math.PI / RINGS)]);
  const trigSmall=trig.filter((_,i)=>i%2===0), latSmall=lat.filter((_,i)=>i%2===0);
  const rgba = (rgb, light) => 'rgb(' + rgb.map(x => Math.max(0, Math.min(255, Math.round(x * light)))).join(',') + ')';
  function mount(canvas, options = {}) {
    const ctx = canvas?.getContext?.('2d', {alpha: true});
    if (!ctx) return {setState() {}, spin() {}, destroy() {}};
    const state = {...options};
    const palette = {
      coral: [217, 94, 105], pink: [224, 122, 169], red: [208, 69, 82],
      purple: [143, 105, 192], lilac: [174, 140, 222], violet: [143, 105, 192],
      blue: [86, 144, 203], aqua: [70, 167, 166], teal: [62, 157, 152], mint: [112, 188, 154],
      green: [106, 155, 101], yellow: [239, 176, 86], gold: [228, 168, 72],
      white: [252, 239, 224], black: [66, 52, 74], brown: [146, 89, 63]
    };
    let yaw = -.40, motion = null, pointer = null, frame = 0, gone = false, eyeClosed = false;
    let box = {w: 0, h: 0, dpr: 1};
    const now = () => performance.now();
    const enabled = v => Boolean(v && v !== 'none' && v !== 'off' && v !== 'нет');
    function swatch(v, fallback) {
      const value = typeof v === 'object' && v ? v.color ?? v.id : v;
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
      const body=[177,106,64], warm=[196,126,75], feet=[139,81,56], deep=[102,60,49], creme=[214,153,101], muzzle=[216,151,100];
      add(0,-.25,-.16,.75,.62,.90,body);
      add(0,-.56,.20,.55,.40,.71,[185,112,68]);
      for (const x of [-.42,.42]) {
        add(x,-.82,-.66,.25,.34,.30,feet);
        add(x,-.95,-.55,.25,.16,.35,[158,91,56]);
        add(x,-.81,.42,.23,.35,.29,feet);
        add(x,-.94,.57,.24,.16,.33,[156,90,56]);
      }
      add(0,.21,.43,.60,.55,.58,warm);
      for (const x of [-.40,.40]) {
        add(x,.75,.27,.15,.19,.153,deep);
        add(x,.773,.377,.092,.114,.071,[176,112,99]);
      }
      add(0,.065,.86,.53,.365,.38,muzzle);
      add(0,.195,1.138,.30,.14,.105,[106,65,55]);
      add(-.116,.207,1.224,.046,.024,.020,[72,50,48]);
      add(.116,.207,1.224,.046,.024,.020,[72,50,48]);
      const happy = /happy|joy|рад|весел/i.test(String(state.mood ?? ''));
      const sleepy = /sleep|tired|спит|сон/i.test(String(state.mood ?? ''));
      const eyeHeight = sleepy || eyeClosed ? .020 : .071;
      for (const x of [-.37,.37]) {
        add(x,.367,.805,.067,eyeHeight,.050,[59,42,40]);
        if (!eyeClosed && !sleepy) add(x-.016,.394,.847,.018,.020,.013,[255,242,216]);
        add(x * 1.14,.23,.855,.121,.048,.039,happy ? [227,135,113] : [214,132,104]);
      }
      for (const x of [-.093,0,.093]) add(x,-.074+(happy?Math.abs(x)*.31:0),1.194,.059,.019,.021,[127,78,59]);
      if (enabled(state.hat)) {
        const type = String(state.hat?.id ?? state.hat);
        const color = swatch(state.hat,'purple');
        if (/crown|корон/i.test(type)) {
          add(0,.77,.43,.47,.095,.42,color);
          for (const x of [-.30,0,.30]) add(x,.87+(x===0?.08:0),.47,.095,.16,.095,color);
        } else if (/bow|бант/i.test(type)) {
          add(.30,.78,.59,.095,.063,.07,[242,157,213]);
          add(.15,.79,.57,.127,.087,.06,[179,110,208]);
          add(.42,.79,.57,.124,.087,.06,[179,110,208]);
        } else {
          add(0,.72,.48,.52,.10,.46,swatch(state.hat,'purple'));
          add(0,.79,.43,.42,.23,.39,color);
          add(0,.99,.44,.10,.10,.10,swatch(state.hat,'mint'));
        }
      }
      if (enabled(state.glasses)) {
        const ring = swatch(state.glasses,'black');
        add(0,.363,.869,.23,.022,.024,ring);
        for (const cx of [-.368,.368]) {
          const cz=.870;
          for(let n=0;n<12;n++){
            const a=n/12*TAU;
            add(cx+.099*Math.cos(a),.367+.104*Math.sin(a),cz,.032,.032,.026,ring);
          }
          add(cx*1.30,.388,.776,.029,.026,.131,ring);
        }
      }
      if (enabled(state.vest)) {
        add(0,-.39,-.12,.765,.52,.75,[94,148,139]);
        add(0,-.39,.28,.56,.41,.55,[121,182,164]);
        for (const y of [-.38,-.54])add(0,y,.78,.047,.047,.035,[245,193,108]);
      }
      if (enabled(state.scarf)) {
        const color = swatch(state.scarf,'coral');
        add(0,-.25,.48,.62,.125,.57,color);
        add(.26,-.32,.95,.16,.16,.14,color);
        add(.34,-.49,.94,.105,.228,.101,color);
        add(.19,-.48,.979,.092,.21,.088,color);
      }
      if (enabled(state.watch)) {
        const color = swatch(state.watch,'teal');
        add(.42,-.79,.57,.242,.082,.28,color);
        add(.55,-.79,.784,.137,.121,.072,[218,175,91]);
        add(.55,-.79,.835,.087,.081,.031,creme);
        add(.55,-.77,.861,.014,.036,.012,[82,62,70]);
        add(.578,-.794,.860,.03,.012,.013,[82,62,70]);
      }
      return b;
    }
    let mesh = build();
    function draw() {
      if (gone) return;
      const w=box.w, h=box.h;
      if (w<=1 || h<=1) return;
      const c=Math.cos(yaw), s=Math.sin(yaw), lift=.27, level=.963;
      const unit=Math.min(w/3.30,h/2.94), cx=w*.5, cy=h*.52;
      function view(x,y,z) {
        const ahead=z*c-x*s;
        return [x*c+z*s,y*level-ahead*lift,ahead*level+y*lift];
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
      for(const m of mesh) {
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
          const normal=view((dx*c-aa*s)/(m.rx*m.rx),yy/(m.ry*m.ry),(dx*s+aa*c)/(m.rz*m.rz));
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
    function stopMotion() { motion=null;if(frame){cancelAnimationFrame(frame);frame=0;} }
    function animate(t) {
      if(!motion||gone){frame=0;return;}
      const elapsed=Math.min(1,(t-motion.t)/motion.duration);
      const progress=1-(1-elapsed)**3;
      yaw=motion.start+motion.distance*progress;
      draw();
      if(elapsed<1)frame=requestAnimationFrame(animate);else {frame=0;motion=null;yaw%=TAU;}
    }
    function spin() {
      stopMotion();
      if(reduce()){yaw=(yaw+Math.PI*.42)%TAU;draw();return;}
      motion={t:now(),start:yaw,distance:TAU,duration:850};
      frame=requestAnimationFrame(animate);
    }
    function resize() {
      const rect=canvas.getBoundingClientRect();
      const w=Math.round(rect.width),h=Math.round(rect.height),dpr=Math.min(2,window.devicePixelRatio||1);
      if(w<=1||h<=1)return;
      if(w===box.w&&h===box.h&&dpr===box.dpr)return;
      box={w,h,dpr};
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);draw();
    }
    function down(e) {
      if(pointer || (typeof e.button==='number' && e.button!==0))return;
      stopMotion();pointer={id:e.pointerId,x:e.clientX};
      try{canvas.setPointerCapture(e.pointerId);}catch{}
    }
    function move(e) {
      if(!pointer||e.pointerId!==pointer.id)return;
      yaw=(yaw+(e.clientX-pointer.x)*.014)%TAU;
      pointer.x=e.clientX;draw();
    }
    function up(e) {
      if(pointer?.id!==e.pointerId)return;
      pointer=null;
      try{if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);}catch{}
    }
    function key(e) {
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stopMotion();yaw+=(e.key==='ArrowRight'?1:-1)*Math.PI/10;draw();}
      if(e.key==='Enter'||e.key===' '){e.preventDefault();spin();}
    }
    const events=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['lostpointercapture',up],['keydown',key]];
    for(const [name,fn] of events)canvas.addEventListener(name,fn);
    const oldTouch=canvas.style.touchAction;
    canvas.style.touchAction='pan-y';
    if(!canvas.hasAttribute('tabindex'))canvas.tabIndex=0;
    if(!canvas.hasAttribute('aria-label'))canvas.setAttribute('aria-label','Объёмная модель капибары. Перетащи или нажми стрелки, чтобы повернуть.');
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
    if(observer)observer.observe(canvas);else window.addEventListener('resize',resize);
    resize();
    function setState(next) {
      if(gone||!next||typeof next!=='object')return;
      Object.assign(state,next);mesh=build();resize();draw();
    }
    function destroy() {
      if(gone)return;
      if(pointer)try{if(canvas.hasPointerCapture(pointer.id))canvas.releasePointerCapture(pointer.id);}catch{}
      gone=true;stopMotion();pointer=null;
      for(const [name,fn] of events)canvas.removeEventListener(name,fn);
      if(observer)observer.disconnect();else window.removeEventListener('resize',resize);
      canvas.style.touchAction=oldTouch;
    }
    return Object.freeze({setState,spin,destroy});
  }
  window.IslandsPetModel=Object.freeze({mount});
})();
