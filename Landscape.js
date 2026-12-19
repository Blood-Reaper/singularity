const LOOP_MS = 12500;
const canvas = document.querySelector("canvas");
const context = canvas.getContext("webgl2");
const render = context ? createLandscape(canvas, context) : createFallback(canvas);

let elapsed = 0;
let last = performance.now();
let paused = false;
let nextFrame;

function draw(now) {
  elapsed = (elapsed + Math.max(0, now - last)) % LOOP_MS;
  last = now;
  render(elapsed / LOOP_MS);
  if (!paused) nextFrame = requestAnimationFrame(draw);
}
function toggle() {
  paused = !paused;
  if (paused) cancelAnimationFrame(nextFrame);
  else {
    last = performance.now();
    nextFrame = requestAnimationFrame(draw);
  }
}
canvas.addEventListener("click", toggle);
window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    if (!event.repeat) toggle();
  }
});
draw(last);

function createLandscape(canvas, context) {
  const { EffectComposer, RenderPass, UnrealBloomPass, OutputPass } = THREE;
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  const phaseUniform = { value: 0 },
    ratio = 16 / 9;
  // Shader coordinates use the shadow radius as one unit.
  const common = `
uniform float phase;
const float TAU=6.28318530718;
const vec2 center=vec2(.41,.06);
const vec2 moon=vec2(-1.25,-.55);
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float sq(float x){return x*x;}
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 heat(float e){return vec3(1.55*e,.45*e+.37*e*e,.12*e+.26*e*e);}
`;
  const surface = new THREE.ShaderMaterial({
    uniforms: { phase: phaseUniform },
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 v;void main(){v=position.xy*vec2(3.2,1.8);gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:
      common +
      `
 varying vec2 v;
 float stars(vec2 p,float n){
  vec2 cell=floor(p*n),uv=fract(p*n)-.5;
  float h=hash(cell);
  vec2 d=uv-.69*(vec2(hash(cell+7.),hash(cell-9.))-.5);
  return pow(h,18.)*(exp(-dot(d,d)*650.)+.055*exp(-dot(d,d)*35.))*(.7+.3*sin(phase+90.*h));
 }
 // A tileable moving texture in polar coordinates. Adjacent bands shear past each other.
 float stream(float u,float r,float cycles){
  float k=TAU*u-phase*cycles;
  vec2 f=vec2(cos(k),sin(k));
  float a=noise(f*3.+vec2(r*11.,r*19.));
  float b=noise(f*9.+vec2(r*61.,r*37.)+a*.9);
  float c=noise(f*26.+vec2(r*145.,r*94.)+b);
  return .16+a*.55+b*b*1.35+c*c*.85;
 }
 void main(){
  vec2 p=rot(-.202)*(v-center);
  float r=length(p),a=atan(p.y,p.x),u=a/TAU;
  float fog=noise(v*2.1)*noise(v*5.)*noise(v*16.);
  float galaxy=exp(-sq((v.y+.38*v.x+.48*sin(v.x*1.4))/.59));
  vec3 col=vec3(.001,.001,.003)+vec3(.029,.038,.084)*fog*galaxy;
  col+=vec3(.8,.86,1.)*(stars(v,34.)+stars(v,67.)*.56+stars(v,110.)*galaxy*.7);
  col*=smoothstep(.97,1.06,r);
  float width=.119+.075*sin(a)+.065*pow(max(0.,-sin(a)),2.);
  float d=(r-1.)/width;
  float rim=exp(-sq((d-.53)/.8))*smoothstep(-.25,.16,d);
  float light=.0;
  if(r>.91&&r<1.94){
   float l=stream(-u,r,1.)*.64+stream(-u,r+.4,2.)*.36;
   light=rim*(1.24+1.32*l)+.37*exp(-sq((d-1.)/1.85))*pow(l,3.)*smoothstep(0.,.65,d);
   light+=.65*exp(-sq((r-1.)/.013));
  }
  // The far side of the disk rises continuously into the upper image.
  // Its contour satisfies (radius - R) * height = K.
  light*=1.-.83*smoothstep(-.18,.12,p.y)*(1.-smoothstep(.36,.98,p.y));
  if(p.y>-.22 && r>.96){
   float h=p.y+.019, gap=r-1.025;
   float dist=.5*(gap+h-sqrt(sq(gap-h)+.308));
   float bend=exp(-sq((abs(p.x)-1.2)/.77));
   float path=sign(p.x)*sqrt(max(.0001,gap-h+1.044));
   float env=exp(-sq((dist-.013)/(.072+.026*bend)));
   float fil=stream(path*.23585,dist*.99,1.);
   float gate=smoothstep(-.22,-.015,p.y)*(1.-smoothstep(.62,1.16,p.y));
   light+=gate*(.51+1.18*bend)*env*(.43+fil*fil*.72);
   light+=gate*.27*bend*exp(-sq(dist/.22))*fil;
  }
  light+=.14*exp(-abs(r-1.04)*10.);
  // Foreground disk narrows as it crosses the shadow.
  float edge=smoothstep(.72,1.8,abs(p.x));
  float w=.059+.029*edge;
  float y=p.y+.061;
  float z=y/w;
  float flare=exp(-sq((abs(p.x)-1.16)/.52));
  if(abs(z)<7.){
   float f=stream(p.x*.106,z*.037,2.)*.58+stream(p.x*.106,z*.032,1.)*.42;
   light+=(.24+pow(f,2.))*exp(-abs(z)*1.42)*(1.45+flare)*exp(-.125*p.x*p.x);
   light+=.18*exp(-abs(z)*.55)*f;
  }
  light+=.28*flare*exp(-abs(y)*7.);
  col+=heat(min(2.3,light*.72))+vec3(.003,.001,.002)*(1.-smoothstep(.65,1.,r));
  float m=length(v-moon);
  vec2 normal=(v-moon)/.127;
  float sun=max(0.,dot(normal,vec2(.61,.79)));
  col=mix(vec3(.0008,.0007,.002)+vec3(.23,.081,.028)*pow(sun,4.)*exp(-abs(m-.127)*95.),col,smoothstep(.125,.129,m));
  gl_FragColor=vec4(col,1.);
 }`,
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), surface);
  backdrop.renderOrder = -1;
  scene.add(backdrop);

  // Each group of streaks has a shared phase and speed. Sample the same
  // trajectory at successive earlier times to draw a tapered history.
  const geometry = new THREE.BufferGeometry(),
    data = [],
    verts = [];
  let seed = 2296;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 530; i++) {
    const type = i < 155 ? 0 : i < 301 ? 1 : 2,
      start = random(),
      band = random(),
      speed = type === 2 ? 1 : band < 0.32 ? 2 : 1;
    for (let j = 0; j < 11; j++) {
      const b = band + (random() - 0.5) * 0.035,
        s = start + 0.035 * (random() - 0.5),
        strength = random() ** 3;
      for (let k = 0; k < 8; k++)
        for (let n = 0; n < 2; n++) {
          data.push(s, b, speed, type);
          verts.push((k + n) / 8, strength, 0);
        }
    }
  }
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geometry.setAttribute("orbit", new THREE.Float32BufferAttribute(data, 4));
  const streaks = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { phase: phaseUniform },
    vertexShader:
      common +
      `
 attribute vec4 orbit;varying float power;varying vec2 location;
 void main(){
  float tail=position.x,b=orbit.y;
  float t=fract(orbit.x+phase/TAU*orbit.z)-tail*(.004+.016*position.y);
  float wave=sin(t*TAU*4.+b*29.+phase);
  vec2 p;
  float alpha=1.;
  if(orbit.w<.5){
   float a=-t*TAU;
   float radius=1.01+b*b*.81+.012*wave;
   p=vec2(cos(a),sin(a))*radius;
   alpha=(.16+.84*pow(.5+.5*sin(a*5.+b*20.),3.))*(1.-.69*b);
  }else if(orbit.w<1.5){
   float x=mix(-4.5,4.5,t);
   p=vec2(x,-.061+(b-.5)*(.15+.065*smoothstep(.7,1.8,abs(x)))+.009*wave);
  }else{
   // Invert the same contour used by the luminous gas. The squared
   // parameter passes smoothly over the top without a left/right jump.
   float b0=clamp(b,0.,1.);
   float R=.994+.105*b0;
   float K=.037+.125*b0*b0;
   float offset=.018+.1*(.5-b0);
   float top=.5*(R+offset+sqrt(sq(R+offset)+4.*K));
   float travel=(2.*t-1.)*2.12;
   float s=travel*travel-R-offset;
   float h=.5*(sqrt(s*s+4.*K)-s);
   float radius=R+s+h;
   float y=h-offset;
   float x=travel*sqrt(max(0.,radius+y));
   p=vec2(x,y)+.004*wave*normalize(vec2(x,y+.3));
   alpha=smoothstep(.005,.11,t)*(1.-smoothstep(.89,.995,t))*(1.-.82*smoothstep(.48,top,y));
  }
  location=rot(.202)*p+center;
  power=(orbit.w>1.5?.69:.44)*alpha*position.y*(1.-tail)*(.7+.3*wave);
  gl_Position=vec4(location/vec2(3.2,1.8),0.,1.);
 }`,
    fragmentShader:
      common +
      `varying float power;varying vec2 location;
 void main(){if(distance(location,moon)<.127)discard;gl_FragColor=vec4(1.,.59,.31,power);}`,
  });
  const plasma = new THREE.LineSegments(geometry, streaks);
  plasma.frustumCulled = false;
  scene.add(plasma);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(960, 540), 0.023, 0.06, 0.85));
  composer.addPass(new OutputPass());
  function resize() {
    const w = Math.min(1920, Math.round(canvas.clientWidth * devicePixelRatio));
    renderer.setSize(w, Math.round(w / ratio), false);
    composer.setSize(w, Math.round(w / ratio));
  }

  function display(progress) {
    phaseUniform.value = progress * 2 * Math.PI;
    composer.render();
  }
  resize();
  window.addEventListener("resize", () => {
    resize();
    if (paused) display(elapsed / LOOP_MS);
  });
  return display;
}
