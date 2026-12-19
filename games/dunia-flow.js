/* =============================================================================
 * dunia-flow.js — window.DuniaFlow: flowing surfaces painted INTO a game's background picture (PRD-90, owner
 * 2026-12-16/18). One WebGL canvas over the host's background, under everything in it. No fluid simulation: a flat
 * gridded plane per falling surface, moved only by textures and time.
 *
 *   var fx = DuniaFlow.mount(host, { spots, img: [w, h], z, quality })   // null when WebGL is missing
 *   fx.set({ off: { pan: true, ... } })   switch single techniques off (tests prove each one is real)
 *   fx.state()   { frames, avgMs, particles, quality, reduced, spots, running }
 *   fx.hold(on)  true keeps the last frame still while the host pauses its own life; false runs on
 *   fx.destroy()
 *
 * A spot (in the picture's own 0..1 coordinates; the canvas maps them with the same "cover, centre" fit as CSS):
 *   { kind: 'waterfall' | 'lavafall', top: [x0, x1, y], bottom: [x0, x1, y], lip: 0.12, pool: [cx, cy, rx, ry],
 *     speed: 1, seed: 0, gain: 1 (opacity of the curtain; < 1 for a painted see-through curtain), mist, prism }
 *   { kind: 'caustics', rect: [x0, y0, x1, y1], floor: 0.8, rays: 5, gain: 1, speed: 1, seed: 0 }   (PRD-90 phase 4)
 *     underwater light: a moving net of bright lines (two panned isoline layers bending each other), strongest at the
 *     floor (rect y = floor) and fading upward, flickering by a slow opacity map, with slanted light shafts that sway.
 *     Switches it answers to: pan, uv, opacity, wave (the shafts), depth (the fade toward the floor).
 *   o.img = 'host' maps 0..1 straight onto the host (a screen drawn in code, with no picture to fit)
 *   { kind: 'sea', quad: [[x, y] top-left, top-right, bottom-right, bottom-left], sun: x, gain: 1, speed: 1, seed: 0 }
 *     (PRD-90 phase 5, v66.6) a flat stretch of water seen from the shore: the quad's top edge is the far water
 *     (horizon side), its bottom edge the near water. Long swell lines that crowd toward the horizon and drift in,
 *     and glints that twinkle, strongest in the sun's column (sun = the picture x of the sun; leave it out for no sun).
 *     Switches: pan, uv, edge, opacity, depth (far water fainter), wave (the glints' twinkle).
 *   o.mask = the picture's own URL: sea spots then light only pixels that read as water (blue-dominant, or bright
 *     in the sun's column), so a post or a hull standing in the water is never painted over. Until it loads, sea
 *     spots wait.
 *   o.pos = 'bottom' for a picture laid out 'center bottom / cover' (default: centre)
 *
 * The twelve techniques (PRD-90 §0), each with its switch name:
 *   1 plane    a 12 x 40 grid per spot                      7 wave   vertex displacement across the plane
 *   2 pan      noise panned down the plane                  8 depth  pool colour from shallow (impact) to deep
 *   3 uv       a second noise distorts the uv               9 flow   flow map: bends toward the lip's middle, two
 *   4 curve    curvature mask whitens the bent lip                   phases cross-faded so it never jumps
 *   5 edge     soft left / right edges                     10 drops  splash droplets (GL points) at the impact
 *   6 opacity  thick and thin curtains (low noise)          11 mist   soft mist quads, faded at the pool surface
 *                                                           12 prism  one faint bow over the foot of a fall (water only;
 *                                                                     red..cyan, never violet: owner palette)
 * Max 30 fps; slow frames step quality down (half particles, then no particles and no mist); reduced motion draws
 * one still frame. rAF only while the tab is visible and the host on screen. A lost context removes the canvas.
 * ========================================================================== */
;(function (W, D) {
  'use strict'
  var PRESET = {
    waterfall: { deep: [0.12, 0.42, 0.62], light: [0.62, 0.86, 0.95], foam: [0.97, 0.99, 1.0], shallow: [0.45, 0.78, 0.86], pdeep: [0.05, 0.28, 0.45], speed: 0.55, drop: [0.92, 0.97, 1.0], mist: [1, 1, 1], prism: 1 },
    caustics: { light: [0.80, 0.97, 1.0], speed: 0.5 },
    sea: { light: [1.0, 0.88, 0.68], glint: [1.0, 0.95, 0.82], speed: 0.45 },
    lavafall: { deep: [0.62, 0.12, 0.02], light: [1.0, 0.55, 0.1], foam: [1.0, 0.92, 0.55], shallow: [1.0, 0.5, 0.08], pdeep: [0.4, 0.06, 0.02], speed: 0.18, drop: [1.0, 0.7, 0.2], mist: [0.42, 0.36, 0.33], prism: 0 }
  }
  var lastError = ''
  // fragment time needs highp where the GPU has it (mediump loses the fraction after a few minutes)
  var HDR = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n'
  var TECH = ['plane', 'pan', 'uv', 'curve', 'edge', 'opacity', 'wave', 'depth', 'flow', 'drops', 'mist', 'prism']

  function reduced () {
    try { if (W.Motion && W.Motion.reduced) return !!W.Motion.reduced() } catch (e) {}
    try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { return false }
  }
  // a tileable value-noise texture (4 channels, different seeds), built once
  function noiseTex (n) {
    var out = new Uint8Array(n * n * 4)
    function lattice (seed, cells) {
      var g = new Float32Array(cells * cells), s = seed * 9301 + 49297
      for (var i = 0; i < g.length; i++) { s = (s * 9301 + 49297) % 233280; g[i] = s / 233280 }
      return function (x, y) {
        var fx = x * cells, fy = y * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0
        var sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty)
        var a = g[(y0 % cells) * cells + (x0 % cells)], b = g[(y0 % cells) * cells + ((x0 + 1) % cells)]
        var c = g[((y0 + 1) % cells) * cells + (x0 % cells)], d = g[((y0 + 1) % cells) * cells + ((x0 + 1) % cells)]
        return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
      }
    }
    var ch = [0, 1, 2, 3].map(function (k) { return [lattice(k * 7 + 1, 8), lattice(k * 7 + 2, 16), lattice(k * 7 + 3, 32)] })
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      for (var k = 0; k < 4; k++) {
        var u = x / n, v = y / n, f = ch[k]
        out[(y * n + x) * 4 + k] = Math.round(255 * Math.min(1, Math.max(0, f[0](u, v) * 0.55 + f[1](u, v) * 0.3 + f[2](u, v) * 0.15)))
      }
    }
    return out
  }

  /* ── shaders ──────────────────────────────────────────────────────────────────────────────────────────────── */
  var FALL_VS = [
    'attribute vec2 a;uniform vec4 T;uniform vec4 B;uniform vec2 view;uniform float tv,lip,wave,seed;varying vec2 uv;varying float curv;',
    'void main(){uv=a;',
    // the trapezoid: top [x0,x1,y] to bottom [x0,x1,y] in pixels; the top band bends over the lip
    '  float x0=mix(T.x,B.x,a.y),x1=mix(T.y,B.y,a.y),y=mix(T.z,B.z,a.y);',
    '  curv=1.0-smoothstep(0.0,lip,a.y);',
    '  vec2 p=vec2(mix(x0,x1,a.x),y-curv*curv*(T.w)*sin(a.x*3.14159));',
    // 7 vertex displacement: a slow sideways ripple that grows down the fall
    '  p.x+=wave*sin(a.y*9.0+tv*3.0+seed)*(x1-x0)*0.018*(1.0-curv)+wave*sin(a.y*23.0-tv*5.0+seed*2.0)*(x1-x0)*0.006;',
    '  gl_Position=vec4(p.x/view.x*2.0-1.0,1.0-p.y/view.y*2.0,0.0,1.0);}'
  ].join('\n')
  var FALL_FS = [
    HDR + 'varying vec2 uv;varying float curv;uniform sampler2D N;uniform float t,spd;uniform vec3 deep,light,foam;',
    'uniform float pan,uvd,cur,edg,opa,flw,aspect,gain;',
    'float n(vec2 q,float c){vec4 s=texture2D(N,q);return c<0.5?s.r:(c<1.5?s.g:(c<2.5?s.b:s.a));}',
    'vec2 flowDir(vec2 q){return vec2((0.5-q.x)*0.35*(1.0-q.y),1.0);}',
    'float streaks(vec2 q,vec2 off){',
    '  vec2 s=vec2(q.x*aspect*2.2,q.y*0.55);',
    '  vec2 d=uvd>0.5?(vec2(n(s*1.7+vec2(0.0,-t*spd*0.6),1.0),n(s*1.3+vec2(0.31,-t*spd*0.5),2.0))-0.5)*0.09:vec2(0.0);',
    '  return n(s+d+off,0.0);}',
    'void main(){',
    '  vec2 q=uv;float ph=t*spd;',
    // 9 flow map: two phases half a cycle apart, each pans along the flow direction, cross-faded
    '  float f0=fract(ph*0.5),f1=fract(ph*0.5+0.5),w0=1.0-abs(1.0-2.0*f0);',
    '  vec2 dir=flw>0.5?flowDir(q):vec2(0.0,1.0);',
    '  float s;',
    '  if(pan>0.5){s=mix(streaks(q,-dir*f1*2.0),streaks(q,-dir*f0*2.0),w0);}else{s=streaks(q,vec2(0.0));}',
    '  float foamy=smoothstep(0.52,0.78,s);',
    // 4 curvature mask: the bent lip is foamier and more opaque
    '  float lipF=cur>0.5?curv:0.0;',
    '  float bottom=smoothstep(0.8,1.0,q.y);',
    '  vec3 col=mix(deep,light,smoothstep(0.25,0.75,s));',
    '  col=mix(col,foam,clamp(foamy*0.8+lipF*0.75+bottom*0.55,0.0,1.0));',
    // 6 opacity map: thick and thin curtains from a slow low-frequency noise
    '  float o=opa>0.5?mix(0.45,0.95,smoothstep(0.3,0.7,n(vec2(q.x*1.3,q.y*0.25-ph*0.08),3.0))):0.82;',
    '  o=max(o,lipF*0.95);',
    // 5 edge falloff, ragged by noise
    '  float e=1.0;if(edg>0.5){float r=n(vec2(q.y*0.8-ph*0.4,0.37),1.0)*0.08;e=smoothstep(0.0,0.14+r,q.x)*smoothstep(1.0,0.86-r,q.x);}',
    '  float a=o*e*(1.0-smoothstep(0.97,1.0,q.y)*0.6)*gain;',
    '  gl_FragColor=vec4(col*a,a);}'
  ].join('\n')
  // PRD-90 phase 4: caustics over a rect (R = x, y, w, h in pixels); uv 0..1 inside it, y down
  var CAU_VS = 'attribute vec2 a;uniform vec4 R;uniform vec2 view;varying vec2 uv;void main(){uv=a*0.5+0.5;uv.y=1.0-uv.y;vec2 p=R.xy+uv*R.zw;gl_Position=vec4(p.x/view.x*2.0-1.0,1.0-p.y/view.y*2.0,0.0,1.0);}'
  var CAU_FS = [
    HDR + 'varying vec2 uv;uniform sampler2D N;uniform float t,spd,aspect,floorY,rays,gain,seed;uniform vec3 col;',
    'uniform float pan,uvd,opa,wav,dep;',
    'float n(vec2 q,float c){vec4 s=texture2D(N,q);return c<0.5?s.r:(c<1.5?s.g:(c<2.5?s.b:s.a));}',
    // a thin bright line where the noise crosses its middle (an isoline): two such layers make the caustic net
    'float iso(float v){return pow(1.0-abs(v*2.0-1.0),9.0);}',
    'void main(){',
    '  vec2 q=vec2(uv.x*aspect,uv.y)*1.6+seed;float ph=t*spd;',
    '  vec2 m1=pan>0.5?vec2(ph*0.031,ph*0.022):vec2(0.0),m2=pan>0.5?vec2(-ph*0.026,ph*0.034):vec2(0.0);',
    // 3 uv distortion: each layer bends the other one, so the lines wobble instead of sliding
    '  vec2 w=uvd>0.5?(vec2(n(q*0.7+m2,3.0),n(q*0.7-m1+0.41,1.0))-0.5)*0.22:vec2(0.0);',
    '  float c=max(iso(n(q+m1+w,2.0)),iso(n(q*1.37+m2-w+0.29,0.0)));',
    // 6 opacity map: patches brighten and dim slowly (sun through moving surface waves)
    '  float o=opa>0.5?mix(0.35,1.0,smoothstep(0.25,0.75,n(q*0.35+vec2(ph*0.012,-ph*0.017),1.0))):0.7;',
    // 8 depth: the net is sharpest at the floor and fades toward the surface
    '  float d=dep>0.5?mix(0.12,1.0,smoothstep(floorY*0.6,floorY,uv.y))*(1.0-smoothstep(floorY+0.02,1.0,uv.y)*0.45):0.6;',
    '  float a=c*o*d*0.55;',
    // 7 the shafts: slanted soft bands from the surface that sway (vertex-free: the band position moves)
    '  if(rays>0.5){float sx=uv.x*aspect+uv.y*0.28+(wav>0.5?sin(ph*0.35+uv.y*2.0)*0.06:0.0);',
    '    float b=pow(max(0.0,sin(sx*rays*3.14159/aspect+seed*3.0)),6.0)*n(vec2(sx*0.9,ph*0.05),3.0);',
    '    a+=b*(1.0-smoothstep(0.0,floorY,uv.y))*0.4;}',
    // soft rect edges so the layer has no seam
    '  a*=smoothstep(0.0,0.04,uv.x)*smoothstep(1.0,0.96,uv.x)*gain;',
    '  gl_FragColor=vec4(col*a,a);}'
  ].join('\n')
  // PRD-90 phase 5: a flat sea. The grid's (u, v) maps bilinearly onto the quad: Q = corners in pixels, P = the same
  // corners in picture 0..1 (for the mask); v = 0 is the far edge
  var SEA_VS = 'attribute vec2 a;uniform vec4 QA,QB,PA,PB;uniform vec2 view;varying vec2 uv,pc;void main(){uv=a;' +
    'vec2 p=mix(mix(QA.xy,QA.zw,a.x),mix(QB.zw,QB.xy,a.x),a.y);pc=mix(mix(PA.xy,PA.zw,a.x),mix(PB.zw,PB.xy,a.x),a.y);' +
    'gl_Position=vec4(p.x/view.x*2.0-1.0,1.0-p.y/view.y*2.0,0.0,1.0);}'
  var SEA_FS = [
    HDR + 'varying vec2 uv,pc;uniform sampler2D N,M;uniform float t,spd,aspect,sun,gain,seed,hasM;uniform vec3 col,glc;',
    'uniform float pan,uvd,edg,opa,dep,wav;',
    'float n(vec2 q,float c){vec4 s=texture2D(N,q);return c<0.5?s.r:(c<1.5?s.g:(c<2.5?s.b:s.a));}',
    'void main(){',
    // perspective: far water (v = 0) is z times further, so its pattern is z times smaller
    '  float z=1.0/(uv.y*0.85+0.15),ph=t*spd;',
    '  vec2 q=vec2((uv.x-0.5)*aspect*z*0.22,z*0.9)+seed;',
    '  vec2 m=pan>0.5?vec2(ph*0.013,-ph*0.05):vec2(0.0);',
    // 3 uv distortion: the swell lines wobble instead of sliding as rigid rows
    '  vec2 w=uvd>0.5?(vec2(n(q*0.6+m*0.7,3.0),n(q*0.6-m+0.37,1.0))-0.5)*0.18:vec2(0.0);',
    // the swell: long horizontal light bands (noise stretched along x)
    '  float sw=smoothstep(0.58,0.8,n(vec2(q.x*0.45,q.y*2.4)+m+w,0.0));',
    // the glints: tiny bright flecks; wave makes each one twinkle
    // the sun's column (sc 1 under the sun, 0 far from it): there the flecks are denser (a lower power keeps more of
    // the noise peaks) and brighter, the glitter path of a low sun
    '  float sc=sun<0.0?0.45:exp(-pow((pc.x-sun)/0.06,2.0));',
    '  float g0=n(vec2(q.x*5.0,q.y*9.0)+m*3.0+w*2.0,2.0),g=pow(g0,mix(16.0,7.0,sc))*3.0;',
    '  if(wav>0.5)g*=0.35+0.65*(0.5+0.5*sin(ph*9.0+g0*40.0));',
    '  g*=mix(0.3,1.4,sc);',
    // 6 opacity map: patches of the surface catch more light than others
    '  float o=opa>0.5?mix(0.35,1.0,smoothstep(0.3,0.7,n(q*0.12+vec2(ph*0.006,0.0),1.0))):0.7;',
    // 8 depth: far water fainter (its flecks are below a pixel), near water clearer
    '  float d=dep>0.5?mix(0.3,1.0,smoothstep(0.0,0.75,uv.y)):0.65;',
    // 5 soft edges on all four sides, so the layer has no seam against the shore or the horizon
    '  float e=edg>0.5?smoothstep(0.0,0.06,uv.x)*smoothstep(1.0,0.94,uv.x)*smoothstep(0.0,0.08,uv.y)*smoothstep(1.0,0.86,uv.y):1.0;',
    // the picture's own pixels: only water (blue-dominant) or a bright sun path lights up
    '  float k=1.0;if(hasM>0.5){vec3 c=texture2D(M,pc).rgb;k=max(smoothstep(0.02,0.12,c.b-c.r*0.8),smoothstep(0.62,0.85,max(c.r,c.g))*step(0.25,sc));}',
    '  float f=o*d*e*k*gain;',
    '  vec3 rgb=(col*sw*0.16+glc*min(g,1.0)*0.85)*f;',
    '  float a=clamp((sw*0.16+min(g,1.0)*0.85)*f,0.0,1.0);',
    '  gl_FragColor=vec4(rgb,a);}'
  ].join('\n')
  var POOL_VS = 'attribute vec2 a;uniform vec4 P;uniform vec2 view;varying vec2 l;void main(){l=a;vec2 p=P.xy+a*P.zw;gl_Position=vec4(p.x/view.x*2.0-1.0,1.0-p.y/view.y*2.0,0.0,1.0);}'
  var POOL_FS = [
    HDR + 'varying vec2 l;uniform sampler2D N;uniform float t,dep;uniform vec3 sh,dp,foam;',
    'void main(){float r=length(l);if(r>1.0)discard;',
    // 8 depth gradient: shallow and foamy at the impact (top of the ellipse), deep toward the far rim
    '  float d=dep>0.5?smoothstep(0.0,1.0,length(vec2(l.x,(l.y+0.7)*0.8))):0.5;',
    '  vec3 c=mix(sh,dp,d);',
    '  float ring=sin(r*22.0-t*4.0)*0.5+0.5;',
    '  float n0=texture2D(N,l*0.6+vec2(t*0.03,t*0.05)).g;',
    '  float fo=smoothstep(0.55,0.95,n0)*(1.0-d)*0.9+ring*0.12*(1.0-r);',
    '  c=mix(c,foam,clamp(fo,0.0,1.0));',
    '  float a=smoothstep(1.0,0.6,r)*0.5;',
    '  gl_FragColor=vec4(c*a,a);}'
  ].join('\n')
  var PT_VS = 'attribute vec3 a;uniform vec2 view;varying float al;void main(){al=a.z;gl_PointSize=mix(2.0,5.0,a.z);gl_Position=vec4(a.x/view.x*2.0-1.0,1.0-a.y/view.y*2.0,0.0,1.0);}'
  var PT_FS = HDR + 'varying float al;uniform vec3 col;void main(){vec2 c=gl_PointCoord-0.5;float r=dot(c,c)*4.0;if(r>1.0)discard;float a=(1.0-r)*al;gl_FragColor=vec4(col*a,a);}'
  var MIST_VS = 'attribute vec4 a;attribute float b;uniform vec2 view;varying vec2 l;varying float lf;void main(){l=a.zw;lf=b;gl_Position=vec4(a.x/view.x*2.0-1.0,1.0-a.y/view.y*2.0,0.0,1.0);}'
  var MIST_FS = [
    HDR + 'varying vec2 l;varying float lf;uniform float surf,fade,arc;uniform vec3 col;',
    'vec3 hue(float h){return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0);}',
    'void main(){vec2 c=l*2.0-1.0;float r2=dot(c,c);if(r2>1.0)discard;',
    // 12 spectral dispersion: ONE thin bow over the foot of the fall, upper half only, faded at its feet; red outside to
    //    cyan inside (hue 0..0.5): the owner palette has no violet, so the bow stops before blue
    '  if(arc>0.5){float r=sqrt(r2);float band=smoothstep(0.8,0.85,r)*smoothstep(0.98,0.93,r);float up=smoothstep(0.1,0.55,-c.y);',
    '    float a=band*up*0.13;gl_FragColor=vec4(hue(clamp((0.96-r)/0.14,0.0,1.0)*0.5)*a,a);return;}',
    // 11 mist puff: gaussian, fading in and out over its life (lf), and at the pool surface (soft particle: a painted
    //    picture has no depth buffer, so the surface is a line)
    '  float a=exp(-r2*3.0)*0.2*lf;',
    '  a*=mix(1.0,smoothstep(0.0,fade,gl_FragCoord.y-surf),step(0.5,fade));',
    '  gl_FragColor=vec4(col*a,a);}'
  ].join('\n')

  function compile (gl, vs, fs) {
    function sh (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s }
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
    for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm) }
    return { p: p, u: u, a: gl.getAttribLocation(p, 'a') }
  }

  function mount (host, o) {
    o = o || {}
    if (!host || !o.spots || !o.spots.length) return null
    var cv = D.createElement('canvas'), gl
    cv.className = 'dflow'; cv.setAttribute('aria-hidden', 'true')
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:' + (o.z == null ? 0 : o.z)
    try { gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'low-power' }) } catch (e) {}
    if (!gl) { lastError = 'no webgl'; return null }
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative'
    if (o.z < 0) host.style.isolation = 'isolate'   // z -1: over the host's own background, under all its children
    if (o.after && o.after.parentNode === host) host.insertBefore(cv, o.after.nextSibling); else host.insertBefore(cv, host.firstChild)
    var progs
    try { progs = { fall: compile(gl, FALL_VS, FALL_FS), pool: compile(gl, POOL_VS, POOL_FS), pt: compile(gl, PT_VS, PT_FS), mist: compile(gl, MIST_VS, MIST_FS), cau: compile(gl, CAU_VS, CAU_FS), sea: compile(gl, SEA_VS, SEA_FS) } } catch (e) { lastError = String(e && e.message || e); cv.remove(); return null }
    var off = {}, st = { frames: 0, ms: 0, avgMs: 0, quality: o.quality == null ? 2 : o.quality, running: false, reduced: reduced(), particles: 0 }
    // static buffers: the fall grid, the pool fan
    var GX = 12, GY = 40, grid = [], idx = []
    for (var y = 0; y <= GY; y++) for (var x = 0; x <= GX; x++) grid.push(x / GX, y / GY)
    for (y = 0; y < GY; y++) for (x = 0; x < GX; x++) { var i0 = y * (GX + 1) + x; idx.push(i0, i0 + 1, i0 + GX + 1, i0 + 1, i0 + GX + 2, i0 + GX + 1) }
    var gridBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW)
    var idxBuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW)
    var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    var ptBuf = gl.createBuffer(), mistBuf = gl.createBuffer()
    var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 128, 128, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTex(128))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

    // the picture as a mask for sea spots (downscaled to <= 512 px: a mask needs no detail finer than a post)
    var mtex = null
    if (o.mask) { var mim = new Image(); mim.onload = function () {
      try { var k = Math.min(1, 512 / Math.max(mim.width, mim.height)), mc = D.createElement('canvas'); mc.width = Math.max(1, Math.round(mim.width * k)); mc.height = Math.max(1, Math.round(mim.height * k))
        mc.getContext('2d').drawImage(mim, 0, 0, mc.width, mc.height)
        var tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mc)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.activeTexture(gl.TEXTURE0)
        mtex = tx; last = 0; kick() } catch (e) { lastError = 'mask: ' + (e && e.message || e) } }
      mim.src = o.mask }
    var Wd = 0, Ht = 0, px = 1, map = null
    function fit () {
      var r = host.getBoundingClientRect(); px = Math.min(1.25, W.devicePixelRatio || 1) * (st.quality >= 2 ? 1 : 0.7)
      Wd = Math.max(1, Math.round(r.width * px)); Ht = Math.max(1, Math.round(r.height * px)); cv.width = Wd; cv.height = Ht
      if (o.img === 'host') { map = { s: 1, ox: 0, oy: 0, iw: Wd, ih: Ht, host: true }; return }
      var iw = (o.img || [16, 9])[0], ih = (o.img || [16, 9])[1], s = Math.max(Wd / iw, Ht / ih)
      map = { s: s, ox: (Wd - iw * s) / 2, oy: o.pos === 'bottom' ? Ht - ih * s : (Ht - ih * s) / 2, iw: iw, ih: ih }
    }
    function X (fx) { return map.ox + fx * map.iw * map.s }
    function Y (fy) { return map.oy + fy * map.ih * map.s }
    // particles per spot (CPU, small)
    var parts = o.spots.map(function () { return [] }), mists = o.spots.map(function (sp, k) {
      var m = []; for (var i = 0; i < 6; i++) m.push({ ph: i / 6 + k * 0.13, sp: 0.6 + (i % 3) * 0.2 }); return m
    })
    function spawn (sp, list, dt) {
      if (off.drops || st.quality < 1) { list.length = 0; return }
      var max = st.quality >= 2 ? 80 : 40, want = Math.min(max, list.length + Math.round(dt * 90))
      var bx0 = X(sp.bottom[0]), bx1 = X(sp.bottom[1]), by = Y(sp.bottom[2]), w = bx1 - bx0
      while (list.length < want) list.push({ x: bx0 + Math.random() * w, y: by, vx: (Math.random() - 0.5) * w * 1.6, vy: -(0.25 + Math.random() * 0.6) * w * 2.2, life: 1 })
      for (var i = list.length - 1; i >= 0; i--) {
        var p = list[i]; p.vy += w * 6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.4
        if (p.life <= 0 || (p.vy > 0 && p.y > by + w * 0.15)) list.splice(i, 1)
      }
    }
    var t0 = performance.now(), last = 0, raf = 0, visible = true, onScreen = true, held = false, slow = 0, snapCb = null, fixT = null
    function drawSpot (sp, k, t, dt) {
      var pr = PRESET[sp.kind] || PRESET.waterfall, spd = pr.speed * (sp.speed || 1)
      if (sp.kind === 'sea') {
        if (o.mask && !mtex) return   // wait for the mask: never paint a post or a hull
        var G = progs.sea, qd = sp.quad, qx = function (i) { return X(qd[i][0]) }, qy = function (i) { return Y(qd[i][1]) }
        gl.useProgram(G.p); gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf); gl.enableVertexAttribArray(G.a); gl.vertexAttribPointer(G.a, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf)
        gl.uniform4f(G.u.QA, qx(0), qy(0), qx(1), qy(1)); gl.uniform4f(G.u.QB, qx(2), qy(2), qx(3), qy(3))
        gl.uniform4f(G.u.PA, qd[0][0], qd[0][1], qd[1][0], qd[1][1]); gl.uniform4f(G.u.PB, qd[2][0], qd[2][1], qd[3][0], qd[3][1])
        gl.uniform2f(G.u.view, Wd, Ht); gl.uniform1f(G.u.t, t); gl.uniform1f(G.u.spd, spd)
        gl.uniform1f(G.u.aspect, Math.max(1, qx(1) - qx(0)) / Math.max(1, Math.max(qy(2), qy(3)) - Math.min(qy(0), qy(1))))
        gl.uniform1f(G.u.sun, sp.sun == null ? -1 : sp.sun); gl.uniform1f(G.u.gain, sp.gain == null ? 1 : sp.gain); gl.uniform1f(G.u.seed, (sp.seed || k) * 0.31)
        gl.uniform3fv(G.u.col, pr.light); gl.uniform3fv(G.u.glc, pr.glint)
        gl.uniform1f(G.u.pan, off.pan ? 0 : 1); gl.uniform1f(G.u.uvd, off.uv ? 0 : 1); gl.uniform1f(G.u.edg, off.edge ? 0 : 1); gl.uniform1f(G.u.opa, off.opacity ? 0 : 1)
        gl.uniform1f(G.u.dep, off.depth ? 0 : 1); gl.uniform1f(G.u.wav, off.wave ? 0 : 1)
        gl.uniform1i(G.u.N, 0); gl.uniform1f(G.u.hasM, mtex ? 1 : 0)
        if (mtex) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mtex); gl.uniform1i(G.u.M, 1); gl.activeTexture(gl.TEXTURE0) } else gl.uniform1i(G.u.M, 0)
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0)
        return
      }
      if (sp.kind === 'caustics') {
        var C = progs.cau, rc = sp.rect || [0, 0, 1, 1], rx = X(rc[0]), ry = Y(rc[1]), rw = X(rc[2]) - rx, rh = Y(rc[3]) - ry
        gl.useProgram(C.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(C.a); gl.vertexAttribPointer(C.a, 2, gl.FLOAT, false, 0, 0)
        gl.uniform4f(C.u.R, rx, ry, rw, rh); gl.uniform2f(C.u.view, Wd, Ht); gl.uniform1f(C.u.t, t); gl.uniform1f(C.u.spd, spd)
        gl.uniform1f(C.u.aspect, rw / Math.max(1, rh)); gl.uniform1f(C.u.floorY, sp.floor == null ? 0.8 : sp.floor); gl.uniform1f(C.u.rays, sp.rays == null ? 5 : sp.rays)
        gl.uniform1f(C.u.gain, sp.gain == null ? 1 : sp.gain); gl.uniform1f(C.u.seed, (sp.seed || k) * 0.37); gl.uniform3fv(C.u.col, pr.light)
        gl.uniform1f(C.u.pan, off.pan ? 0 : 1); gl.uniform1f(C.u.uvd, off.uv ? 0 : 1); gl.uniform1f(C.u.opa, off.opacity ? 0 : 1); gl.uniform1f(C.u.wav, off.wave ? 0 : 1); gl.uniform1f(C.u.dep, off.depth ? 0 : 1)
        gl.uniform1i(C.u.N, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        return
      }
      var T = [X(sp.top[0]), X(sp.top[1]), Y(sp.top[2]), (Y(sp.bottom[2]) - Y(sp.top[2])) * 0.04], B = [X(sp.bottom[0]), X(sp.bottom[1]), Y(sp.bottom[2]), 0]
      // pool first (behind the fall)
      if (sp.pool) {
        var P = progs.pool, pc = sp.pool; gl.useProgram(P.p)
        gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(P.a); gl.vertexAttribPointer(P.a, 2, gl.FLOAT, false, 0, 0)
        gl.uniform4f(P.u.P, X(pc[0]), Y(pc[1]), pc[2] * map.iw * map.s, pc[3] * map.ih * map.s); gl.uniform2f(P.u.view, Wd, Ht)
        gl.uniform1f(P.u.t, t); gl.uniform1f(P.u.dep, off.depth ? 0 : 1); gl.uniform3fv(P.u.sh, pr.shallow); gl.uniform3fv(P.u.dp, pr.pdeep); gl.uniform3fv(P.u.foam, pr.foam)
        gl.uniform1i(P.u.N, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
      var F = progs.fall; gl.useProgram(F.p)
      gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf); gl.enableVertexAttribArray(F.a); gl.vertexAttribPointer(F.a, 2, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf)
      gl.uniform4fv(F.u.T, T); gl.uniform4fv(F.u.B, B); gl.uniform2f(F.u.view, Wd, Ht); gl.uniform1f(F.u.t, t); gl.uniform1f(F.u.tv, t); gl.uniform1f(F.u.spd, spd)
      gl.uniform1f(F.u.lip, off.curve ? 0.0001 : (sp.lip || 0.12)); gl.uniform1f(F.u.wave, off.wave ? 0 : 1); gl.uniform1f(F.u.seed, (sp.seed || k) * 1.7)
      gl.uniform3fv(F.u.deep, pr.deep); gl.uniform3fv(F.u.light, pr.light); gl.uniform3fv(F.u.foam, pr.foam)
      gl.uniform1f(F.u.pan, off.pan ? 0 : 1); gl.uniform1f(F.u.uvd, off.uv ? 0 : 1); gl.uniform1f(F.u.cur, off.curve ? 0 : 1); gl.uniform1f(F.u.edg, off.edge ? 0 : 1)
      gl.uniform1f(F.u.opa, off.opacity ? 0 : 1); gl.uniform1f(F.u.flw, off.flow ? 0 : 1); gl.uniform1f(F.u.aspect, (B[1] - B[0]) / Math.max(1, B[2] - T[2])); gl.uniform1f(F.u.gain, sp.gain == null ? 1 : sp.gain)
      gl.uniform1i(F.u.N, 0)
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0)
      // 10 droplets
      var list = parts[k]; if (!st.reduced) spawn(sp, list, dt)
      if (list.length) {
        var arr = new Float32Array(list.length * 3); list.forEach(function (p, i) { arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = Math.max(0, p.life) })
        var Q = progs.pt; gl.useProgram(Q.p); gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW)
        gl.enableVertexAttribArray(Q.a); gl.vertexAttribPointer(Q.a, 3, gl.FLOAT, false, 0, 0); gl.uniform2f(Q.u.view, Wd, Ht); gl.uniform3fv(Q.u.col, pr.drop)
        gl.drawArrays(gl.POINTS, 0, list.length)
      }
      st.particles += list.length
      // 11 mist (+12 bow) at the foot of a fall that lands in a pool (spot.mist overrides; spot.prism = the one bow)
      if (!off.mist && st.quality >= 1 && (sp.mist != null ? sp.mist : !!sp.pool)) {
        var bx = (X(sp.bottom[0]) + X(sp.bottom[1])) / 2, by = Y(sp.bottom[2]), w = X(sp.bottom[1]) - X(sp.bottom[0]), v = []
        var puff = function (cx, cy, r, life) { v.push(cx - r, cy - r, 0, 0, life, cx + r, cy - r, 1, 0, life, cx - r, cy + r, 0, 1, life, cx + r, cy - r, 1, 0, life, cx + r, cy + r, 1, 1, life, cx - r, cy + r, 0, 1, life) }
        mists[k].forEach(function (m, i) {
          var ph = (m.ph + t * 0.06 * m.sp) % 1
          puff(bx + Math.sin(i * 2.1 + t * 0.3) * w * 0.35, by - ph * w * 0.55, w * (0.35 + ph * 0.55), Math.sin(ph * Math.PI))
        })
        var M = progs.mist, bLoc = gl.getAttribLocation(M.p, 'b'); gl.useProgram(M.p); gl.bindBuffer(gl.ARRAY_BUFFER, mistBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW)
        gl.enableVertexAttribArray(M.a); gl.vertexAttribPointer(M.a, 4, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(bLoc); gl.vertexAttribPointer(bLoc, 1, gl.FLOAT, false, 20, 16)
        gl.uniform2f(M.u.view, Wd, Ht); gl.uniform1f(M.u.surf, Ht - by - w * 0.1); gl.uniform1f(M.u.fade, w * 0.35); gl.uniform1f(M.u.arc, 0); gl.uniform3fv(M.u.col, pr.mist)
        gl.drawArrays(gl.TRIANGLES, 0, v.length / 5)
        if (sp.prism && pr.prism && !off.prism) {
          v = []; puff(bx, by + w * 0.15, w * 1.3, 1)
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); gl.uniform1f(M.u.arc, 1); gl.uniform1f(M.u.fade, 0)
          gl.drawArrays(gl.TRIANGLES, 0, 6)
        }
        gl.disableVertexAttribArray(bLoc)
      }
    }
    function frame (now) {
      raf = 0
      if (!visible || !onScreen || held) { st.running = false; return }
      if (now - last < 1000 / 30 - 2) { raf = W.requestAnimationFrame(frame); return }
      var dt = Math.min(0.1, (now - (last || now)) / 1000); last = now
      var a = performance.now(), t = fixT != null ? fixT : st.reduced ? 3.3 : (now - t0) / 1000
      gl.viewport(0, 0, Wd, Ht); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex)
      st.particles = 0
      o.spots.forEach(function (sp, k) { drawSpot(sp, k, t, dt) })
      var ms = performance.now() - a; st.frames++; st.ms += ms; st.avgMs = st.ms / st.frames
      if (snapCb) { var cb = snapCb; snapCb = null; try { var c2 = D.createElement('canvas'); c2.width = Wd; c2.height = Ht; var x2 = c2.getContext('2d'); x2.drawImage(cv, 0, 0); cb({ w: Wd, h: Ht, px: px, data: x2.getImageData(0, 0, Wd, Ht).data, map: map }) } catch (e) { cb(null) } }
      // quality governor: two seconds of slow frames step down once
      slow = ms > 6 ? slow + 1 : Math.max(0, slow - 1)
      if (slow > 60 && st.quality > 0) { st.quality--; slow = 0; fit() }
      if (st.reduced) { st.running = false; return }
      st.running = true; raf = W.requestAnimationFrame(frame)
    }
    function kick () { if (!raf && visible && onScreen && !held) raf = W.requestAnimationFrame(frame) }
    fit()
    var ro = W.ResizeObserver ? new ResizeObserver(function () { fit(); if (st.reduced) kick() }) : null; if (ro) ro.observe(host)
    var io = W.IntersectionObserver ? new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; kick() }) : null; if (io) io.observe(host)
    function vis () { visible = !D.hidden; kick() }
    D.addEventListener('visibilitychange', vis)
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); api.destroy() })
    kick()
    var api = {
      set: function (c) { if (c && c.off) { off = {}; Object.keys(c.off).forEach(function (k) { if (c.off[k]) off[k] = true }) } if (c && 't' in c) { fixT = c.t == null ? null : +c.t }   // test seam: freeze time at t (null = run)
        if (c && c.stats) { st.frames = 0; st.ms = 0; st.avgMs = 0 } kick(); return api },
      state: function () { return { frames: st.frames, avgMs: +st.avgMs.toFixed(3), particles: st.particles, quality: st.quality, reduced: st.reduced, running: st.running, spots: o.spots.length } },
      canvas: cv,
      // test seam: the pixels of the next frame, read right after it is drawn (the drawing buffer is not preserved)
      snap: function (cb) { snapCb = cb; last = 0; kick() },
      map: function () { return map },
      // hold(true) keeps the last frame still (the host pauses its own life: a question, an overlay); hold(false) runs on
      hold: function (on) { held = !!on; if (!held) { last = 0; kick() } return api },
      destroy: function () { if (raf) W.cancelAnimationFrame(raf); raf = 0; visible = false; if (ro) ro.disconnect(); if (io) io.disconnect(); D.removeEventListener('visibilitychange', vis); cv.remove() }
    }
    return api
  }
  W.DuniaFlow = { mount: mount, PRESET: PRESET, TECH: TECH, error: function () { return lastError } }
})(window, document)
