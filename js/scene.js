(() => {
  const root = document.documentElement;
  const canvas = document.getElementById("scene");
  const button = document.getElementById("knock");
  const reply = document.getElementById("reply");
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  const FRAG = `
precision highp float;
uniform vec2 uRes, uC, uPar;
uniform vec4 uTxt;
uniform float uT, uR, uA, uS, uL, uL2, uSh;

float h1(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float h3(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
float fbm3(vec3 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*n3(p); p=p*2.03+7.7; a*=.5; } return s; }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }

vec3 stars(vec2 uv, float sc, float keep, float px){
  vec2 g=uv*sc, id=floor(g), f=fract(g)-.5;
  float r=h1(id+sc);
  if(r>keep) return vec3(0.);
  vec2 o=(vec2(h1(id+2.3),h1(id+9.1))-.5)*.7;
  float d=length(f-o)/sc, m=pow(h1(id+5.7),7.);
  float s=max(px,.00085)*(.62+.95*m);
  float b=exp(-d*d/(s*s))*(.10+1.5*m) + m*m*.05*exp(-d*260.)*smoothstep(.5,.25,max(abs(f.x),abs(f.y)));
  b*=1.+.28*sin(uT*(.5+1.7*h1(id+1.9))+r*90.);
  return b*mix(vec3(1.,.80,.60),vec3(.76,.92,1.),h1(id+31.));
}
float box(vec2 p, vec2 c, vec2 h){ vec2 d=abs(p-c)-h; return length(max(d,0.))+min(max(d.x,d.y),0.); }

void main(){
  float px=1./uRes.y, asp=uRes.x*px;
  vec2 p=gl_FragCoord.xy*px;

  // House frame: x along the ground, y away from it
  vec2 nrm=vec2(sin(uA),cos(uA)), tan_=vec2(nrm.y,-nrm.x);
  vec2 H=uC+uR*nrm, l=vec2(dot(p-H,tan_),dot(p-H,nrm))/uS;
  float lp=px/uS;

  // World
  vec2 e=p-uC; float r=length(e), ang=atan(e.x,e.y);
  float bump=(fbm(vec2(ang*46.,2.))-.47)*.014*smoothstep(.7,2.2,abs(l.x));
  float d=r-uR-bump;
  float east=.42+.58*smoothstep(-.35,.55,ang);
  float hgt=max(d,0.);

  vec3 col=vec3(0.);
  if(d>-3.*px){
  // Sky, turning slowly
  vec2 q=rot(uT*.0025)*(p-vec2(asp*.3,.95))+uPar*.006;
  col=mix(vec3(.0016,.0040,.0046),vec3(.0004,.0011,.0016),p.y);
  vec2 b=rot(-.72)*q+vec2(0.,.10);
  float w=b.y+.16*(fbm(b*2.2)-.5);
  float band=exp(-w*w*15.);
  float dust=smoothstep(.40,.66,fbm(b*vec2(3.,6.5)+11.))*exp(-w*w*70.);
  col+=band*pow(fbm(b*vec2(2.8,4.6)+4.),1.6)*(1.-.88*dust)*vec3(.024,.025,.021);
  vec3 st=stars(q,15.,.42,px)+stars(q+4.,34.,.42,px)*.8+stars(q+9.,80.,.16+.42*band,px)*.5;

  // Quiet the stars behind the words
  vec2 tq=max(max(uTxt.xy-p,p-uTxt.zw),0.);
  st*=mix(.10,1.,smoothstep(0.,.07,length(tq)));

  // One meteor now and then
  float k=floor(uT/13.), mt=fract(uT/13.)*13.;
  if(k>0. && mt<1.1){
    vec2 a=vec2(asp*(.35+.5*h1(vec2(k,3.))),.80+.16*h1(vec2(k,8.))), dir=normalize(vec2(-.9,-.34));
    vec2 e=p-a-dir*mt*.55; float al=dot(e,-dir), ac=abs(dot(e,vec2(-dir.y,dir.x)));
    st+=vec3(.8,1.,.93)*exp(-ac*ac/(px*px*1.2))*smoothstep(.16,0.,al)*step(0.,al)*sin(3.1416*min(mt/1.1,1.))*.9;
  }

  vec3 air=vec3(.030,.170,.130)*exp(-hgt*26.)+vec3(.012,.055,.048)*exp(-hgt*7.)
          +vec3(.035,.120,.070)*exp(-pow((hgt-.058)/.011,2.))*.34
          +vec3(.050,.022,.012)*exp(-pow((hgt-.105)/.040,2.))*.30;
  col+=air*east;
  col+=st*(1.-.75*exp(-hgt*16.));
  }

  vec2 wl=vec2(-.285,.235), wr=vec2(.285,.235);
  vec3 lamp=vec3(1.,.40,.075);

  if(d<3.*px){
  // Ground: thin snow, lit by the air and by the windows
  float rr=clamp(r/uR,0.,1.), z=sqrt(max(1.-rr*rr,0.));
  vec3 s3=vec3(e/uR,z);
  float t1=fbm3(s3*9.), t2=fbm3(s3*34.+5.);
  float snow=smoothstep(.34,.62,t1*.65+t2*.35);
  float depth=max(-d,0.);
  vec3 gnd=mix(vec3(.10,.13,.12),vec3(.46,.60,.55),snow)*(.55+.75*t2);
  vec3 g=gnd*(vec3(.040,.110,.095)*exp(-depth*13.)+vec3(.007,.017,.017)*exp(-depth*3.2)+.0010)*east;
  float y=max(-l.y,0.);
  float poolL=exp(-pow((l.x-wl.x*(1.+y*.5))/(.13+y*.62),2.))*exp(-y*1.75)*smoothstep(0.,.05,y);
  float poolR=exp(-pow((l.x-wr.x*(1.+y*.5))/(.13+y*.62),2.))*exp(-y*1.75)*smoothstep(0.,.05,y);
  g+=dot(gnd,vec3(.34))*vec3(1.,.40,.085)*(poolL*uL+poolR*uL2)*.60;
  col=mix(col,g,smoothstep(px,-px,d));
  }

  // House
  if(abs(l.x)<.9 && l.y>-.1 && l.y<1.3){
    float wall=box(l,vec2(0.,.205),vec2(.5,.245));
    float slope=(l.y-.44)/.36;
    float roof=max(max(.425-l.y,l.y-.80),abs(l.x)-(.56-.13*slope));
    float chim=box(l,vec2(.22,.84),vec2(.045,.13));
    float aa=lp;
    vec3 hc=vec3(.0055,.0085,.0085);
    col=mix(col,hc*1.2,smoothstep(aa,-aa,chim));
    float plank=.82+.18*smoothstep(.12,.3,abs(fract(l.x*17.)-.5));
    vec3 wc=vec3(.066,.0085,.0050)*plank*(.75+.7*l.y);
    float near=exp(-pow(length(l-wl)/.17,2.))*uL+exp(-pow(length(l-wr)/.17,2.))*uL2;
    wc+=vec3(.19,.036,.012)*near*plank;
    wc=mix(wc,vec3(.075,.085,.076),smoothstep(.030+aa,.030-aa,.5-abs(l.x)));
    col=mix(col,wc,smoothstep(aa,-aa,wall));
    float dr=box(l,vec2(0.,.145),vec2(.070,.165));
    col=mix(col,vec3(.075,.085,.076),smoothstep(aa,-aa,dr-.016));
    col=mix(col,vec3(.010,.021,.020),smoothstep(aa,-aa,dr));
    col=mix(col,hc+vec3(.010,.020,.018)*smoothstep(.45,.80,l.y),smoothstep(aa,-aa,roof));
    col+=vec3(.030,.085,.070)*east*smoothstep(.022,.0,abs(l.y-.795))*smoothstep(aa,-aa,roof);
    for(int i=0;i<2;i++){
      vec2 c=i==0?wl:wr; float on=i==0?uL:uL2;
      float f=box(l,c,vec2(.082,.098));
      col=mix(col,vec3(.085,.095,.085)+vec3(.20,.085,.02)*on,smoothstep(aa,-aa,f-.020));
      vec2 m=l-c;
      vec3 lit=lamp*(1.25-.9*length(m-vec2(0.,.03))/.12*.35)*1.45;
      if(i==0){
        float body=min(length((m-vec2(uSh,.020))/vec2(1.,1.15))-.026, box(m,vec2(uSh,-.075),vec2(.034,.062))-.012);
        lit*=1.-.93*smoothstep(.012,-.006,body);
      }
      vec3 pane=mix(vec3(.004,.010,.011),lit,on);
      float bars=min(abs(m.x),abs(m.y-.012));
      pane*=mix(.16,1.,smoothstep(.006,.006+aa*1.4,bars));
      col=mix(col,pane,smoothstep(aa,-aa,f));
    }
  }
  float gl=length(l-wl), gr=length(l-wr);
  col+=lamp*(uL*(.050*exp(-gl*5.)+.016*exp(-gl*1.5))+uL2*(.050*exp(-gr*5.)+.016*exp(-gr*1.5)));

  col=1.-exp(-col*1.5);
  col=pow(col,vec3(.4545));
  col+=(h1(gl_FragCoord.xy+fract(uT))-.5)/200.;
  gl_FragColor=vec4(col,1.);
}`;

  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  let u = null;
  if (gl) {
    const make = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, make(gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }"));
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
      u = {};
      for (const n of ["uRes", "uC", "uPar", "uTxt", "uT", "uR", "uA", "uS", "uL", "uL2", "uSh"]) u[n] = gl.getUniformLocation(prog, n);
    }
  }
  if (!u) root.classList.add("no-gl");
  canvas.addEventListener("webglcontextlost", () => { u = null; root.classList.add("no-gl"); });

  // Where the world and the house sit, in units of viewport height
  let quality = 1;
  let house = { x: 0, y: 0, s: 0 };
  const layout = () => {
    const wCss = canvas.clientWidth, hCss = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.75) * quality;
    canvas.width = Math.round(wCss * dpr);
    canvas.height = Math.round(hCss * dpr);
    const asp = wCss / hCss;
    const wide = Math.min(Math.max((asp - 0.6) / 0.7, 0), 1);
    const mix = (a, b) => a + (b - a) * wide;
    const R = mix(0.62, 1.55), top = mix(0.27, 0.3), s = mix(0.115, 0.168);
    const cx = asp * mix(0.42, 0.5), cy = top - R;
    const a = Math.asin((asp * mix(0.64, 0.745) - cx) / R);
    house = { x: (cx + R * Math.sin(a)) * hCss, y: hCss - (cy + R * Math.cos(a)) * hCss, s: s * hCss };
    if (!u) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform2f(u.uC, cx, cy);
    gl.uniform1f(u.uR, R);
    gl.uniform1f(u.uA, a);
    gl.uniform1f(u.uS, s);
  };

  const textBox = () => {
    if (!u) return;
    const h = canvas.clientHeight, a = document.querySelector("h1").getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(document.querySelector(".lede"));
    const l = range.getBoundingClientRect(), b = button.getBoundingClientRect();
    const right = Math.max(l.right, reply.getBoundingClientRect().right);
    gl.uniform4f(u.uTxt, a.left / h, 1 - b.bottom / h, right / h, 1 - l.top / h);
  };

  const LINES = [
    "Someone’s home. Not quite ready.",
    "Heard you. The other room is still boxes.",
    "Soon. The paint is drying slowly out here.",
    "You’re early. We like that.",
  ];
  let knocks = 0, start = -1, par = [0, 0], aim = [0, 0], last = 0, raf = 0, slow = 0;
  const END = 5.2;

  // Second window: catches, falters, holds, goes out
  const second = (t) => {
    if (t < 1.6 || t > END) return 0;
    if (t < 1.7) return 0.75;
    if (t < 1.88) return 0.08;
    if (t < 4.7) return Math.min(1, 0.6 + (t - 1.88) * 2);
    return Math.max(0, 1 - (t - 4.7) * 2.4);
  };

  const draw = (now) => {
    if (!u) return;
    const t = now / 1000, k = start < 0 ? -1 : t - start;
    par = par.map((v, i) => v + (aim[i] - v) * 0.05);
    gl.uniform2f(u.uPar, par[0], par[1]);
    gl.uniform1f(u.uT, still.matches ? 6 : t + 6);
    gl.uniform1f(u.uL, still.matches ? 1 : 0.97 + 0.03 * Math.sin(t * 1.7) * Math.sin(t * 0.6));
    gl.uniform1f(u.uL2, still.matches ? (start < 0 ? 0 : 1) : k < 0 ? 0 : second(k));
    gl.uniform1f(u.uSh, still.matches || k < 0 ? -1 : -0.2 + (k - 0.45) * 0.42);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (start < 0 && now - last < 30) return;
    slow = now - last > 55 && now - last < 1000 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 12 && quality > 0.5) { quality *= 0.75; slow = 0; layout(); }
    last = now;
    draw(now);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (!u) return;
    if (still.matches) draw(performance.now());
    else if (!document.hidden) raf = requestAnimationFrame(loop);
  };

  let audio;
  const thud = () => {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      [0, 0.17, 0.34].forEach((at, i) => {
        const t = audio.currentTime + 0.01 + at, o = audio.createOscillator(), g = audio.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(190 - i * 8, t);
        o.frequency.exponentialRampToValueAtTime(70, t + 0.08);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.28, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        o.connect(g).connect(audio.destination);
        o.start(t);
        o.stop(t + 0.15);
      });
    } catch { /* silent is fine */ }
  };

  const knock = () => {
    thud();
    if (start >= 0) return;
    start = performance.now() / 1000;
    reply.textContent = "";
    const line = LINES[knocks++ % LINES.length], wait = still.matches ? 0 : 1900;
    setTimeout(() => { reply.textContent = line; textBox(); root.classList.add("both-lit"); }, wait);
    setTimeout(() => root.classList.remove("both-lit"), 4700);
    setTimeout(() => { start = -1; if (still.matches) run(); }, END * 1000);
    if (still.matches) run();
  };
  button.addEventListener("click", knock);

  // The house itself can be knocked on too
  const onHouse = (ev) => !ev.target.closest("button, h1, p") &&
    Math.abs(ev.clientX - house.x) < house.s * 0.65 && ev.clientY < house.y + 12 && ev.clientY > house.y - house.s;
  document.addEventListener("click", (ev) => { if (onHouse(ev)) knock(); });
  document.addEventListener("pointermove", (ev) => {
    root.style.cursor = onHouse(ev) ? "pointer" : "";
    if (ev.pointerType === "mouse") aim = [ev.clientX / innerWidth - 0.5, ev.clientY / innerHeight - 0.5];
  }, { passive: true });

  addEventListener("scroll", textBox, { passive: true });
  addEventListener("resize", () => { layout(); textBox(); if (still.matches) run(); });
  document.addEventListener("visibilitychange", run);
  still.addEventListener("change", run);
  layout();
  textBox();
  run();
  document.fonts.ready.then(() => { textBox(); run(); });
})();
