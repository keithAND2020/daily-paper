// Landmarks use a 960 x 640 reference frame. The full silhouette sways about
// its seated base. Local breathing, head tilt and hair lag ride on that motion.
(() => {
  const fromScript = document.currentScript.src;
  const BW = 960, BH = 640, columns = 66, rows = 44;
  function spectator(x, y, r) {
    return { head: [x, y, r, r * 1.18], chest: [x, y + r * 1.8, r * 1.55, r],
      hair: [x - r * .2, y - r * .2, r * .65, r * .65], gain: .55,
      outline: [[x-r,y-r*.65],[x-r*.5,y-r],[x+r*.5,y-r],[x+r,y-r*.5],[x+r,y+r*.25],
        [x+r*.55,y+r],[x+r*.65,y+r*1.2],[x+r*1.55,y+r*1.6],[x+r*1.7,650],[x-r*1.7,650],
        [x-r*1.55,y+r*1.6],[x-r*.55,y+r*1.2],[x-r*.5,y+r],[x-r,y+r*.3]] };
  }
  const rigs = {
    cover: [{ head: [648,148,142,164], chest: [727,348,185,132], hair: [545,257,58,107],
      outline: [[493,185],[503,92],[570,26],[694,7],[766,28],[813,100],[800,193],[824,219],[887,230],[962,379],[962,544],[882,554],[750,547],[663,525],[627,501],[589,466],[551,430],[480,408],[430,498],[426,474],[455,395],[458,368],[450,343],[481,308],[515,235]] }],
    reconstruction: [{ head: [793,198,139,139], chest: [862,354,119,118], hair: [890,256,85,93],
      outline: [[653,206],[673,139],[723,92],[791,79],[851,96],[906,137],[940,162],[953,193],[946,230],[934,248],[963,272],[963,358],[923,376],[885,426],[855,495],[808,570],[756,567],[678,542],[641,532],[611,520],[558,493],[547,475],[584,445],[621,461],[639,425],[657,384],[667,345],[676,304],[698,271],[686,236],[671,239]] }],
    'detection-tracking': [{ head: [215,201,140,125], chest: [138,378,130,130], hair: [96,289,80,120],
      outline: [[1,438],[15,330],[43,279],[74,248],[66,204],[89,167],[125,143],[151,109],[211,88],[267,88],[306,108],[335,149],[344,199],[320,229],[323,258],[309,283],[267,290],[242,324],[264,379],[293,451],[244,511],[158,531],[37,541],[-2,528]] }],
    agents: [{ head: [619,163,163,155], chest: [746,307,133,105], hair: [504,250,55,104],
      outline: [[462,140],[490,79],[563,39],[598,6],[668,-5],[710,10],[750,58],[756,101],[781,143],[785,184],[809,206],[836,218],[866,259],[891,325],[851,333],[787,351],[730,396],[729,466],[746,540],[579,534],[523,502],[552,462],[584,416],[601,384],[566,371],[582,329],[551,326],[510,349],[477,331],[479,258],[498,225],[470,211]] }],
    'large-models': [{ head: [455,163,147,166], chest: [422,442,152,122], hair: [524,298,43,121],
      outline: [[258,205],[306,123],[355,46],[406,0],[500,-6],[548,24],[589,115],[594,188],[578,263],[554,305],[537,348],[557,424],[543,448],[567,464],[582,383],[546,340],[539,300],[598,278],[635,320],[604,403],[627,507],[656,642],[232,642],[236,501],[259,430],[304,394],[372,365],[386,324],[354,309],[312,306],[279,276]] }],
    'reinforcement-learning': [{ head: [688,188,135,166], chest: [818,419,126,119], hair: [829,107,73,100],
      outline: [[552,230],[559,147],[585,82],[623,43],[680,24],[753,36],[766,-4],[852,-5],[887,68],[903,126],[895,173],[862,205],[893,218],[938,218],[961,254],[962,544],[865,555],[755,556],[687,548],[565,547],[557,455],[595,351],[610,299],[587,276],[575,292]] }],
    'food-ai': [{ head: [383,116,148,153], chest: [242,243,121,111], hair: [285,113,65,78],
      outline: [[230,113],[242,64],[271,37],[289,22],[315,-4],[466,-4],[503,35],[531,100],[530,159],[506,201],[518,232],[472,245],[451,254],[414,271],[403,324],[359,359],[375,397],[336,445],[222,466],[171,480],[122,460],[100,397],[111,342],[132,274],[145,237],[177,183],[214,160],[255,155]] }],
    'ai-astronomy': [{ head: [569,230,140,155], chest: [646,444,139,121], hair: [678,262,54,82],
      outline: [[438,256],[444,194],[476,141],[515,99],[561,81],[605,85],[661,117],[697,175],[719,223],[725,270],[715,300],[673,335],[695,326],[725,344],[758,330],[781,349],[790,379],[803,398],[802,462],[835,563],[853,641],[373,641],[378,567],[405,492],[413,445],[429,439],[441,388],[458,357],[472,329],[460,309],[449,294]] }],
    conference: [{ head: [395,117,55,52], chest: [392,184,57,37], hair: [363,116,25,33], gain: .58,
      outline: [[336,221],[351,168],[373,149],[347,143],[340,112],[352,84],[380,73],[414,72],[437,84],[446,110],[434,145],[421,155],[448,180],[441,190],[391,205]] },
      spectator(39,485,65), spectator(217,507,64), spectator(759,503,65), spectator(935,515,62)],
  };
  function smooth(t) { t = Math.min(1, Math.max(0, t)); return t*t*(3-2*t); }
  function field(x, y, [cx, cy, rx, ry]) { return smooth((1 - Math.hypot((x-cx)/rx, (y-cy)/ry)) / .65); }
  function boundary(x, y, points) {
    let inside = false, distance = Infinity;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[i], [bx, by] = points[j];
      const dx = bx-ax, dy = by-ay;
      if ((ay > y) !== (by > y) && x < ax + dx*(y-ay)/dy) inside = !inside;
      const t = Math.min(1, Math.max(0, ((x-ax)*dx + (y-ay)*dy)/(dx*dx + dy*dy)));
      const ex = x-ax-t*dx, ey = y-ay-t*dy;
      distance = Math.min(distance, ex*ex + ey*ey);
    }
    // Blend into a narrow band outside the outline so the outline moves too.
    return smooth(((inside ? 1 : -1) * Math.sqrt(distance) + 22) / 29);
  }
  const meshes = new Map();
  function meshFor(key) {
    if (meshes.has(key)) return meshes.get(key);
    const subjects = rigs[key].map(rig => {
      const xs = rig.outline.map(p => p[0]), ys = rig.outline.map(p => p[1]);
      return { rig, left: Math.min(...xs)-22, right: Math.max(...xs)+22,
        top: Math.min(...ys), base: Math.max(...ys) };
    });
    const vertices = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
      const u = i/columns, v = j/rows, x = u*BW, y = v*BH;
      let weights = [0,0,0,0,0,0,0];
      if (i && j && i < columns && j < rows) for (const [actor, subject] of subjects.entries()) {
        const {rig,left,right,top,base} = subject;
        if (x < left || x > right || y < top-22 || y > base+22) continue;
        const edge = smooth(Math.min(x, BW-x, y, BH-y)/22);
        const pin = boundary(x, y, rig.outline) * edge * (rig.gain ?? 1);
        if (!pin) continue;
        const [cx,cy,,ry] = rig.head;
        const h = field(x,y,rig.head), chest = field(x,y,rig.chest), hair = field(x,y,rig.hair);
        const height = Math.max(1, base-top);
        const balance = smooth((base + 12 - y) / (height * .76));
        const swayX = pin * balance * (4 + Math.min(height, base-y) * .021);
        const swayY = pin * balance * (1.4 + (x-cx) * .015);
        weights = [pin*(chest + h*.32), pin*h*(2.4 - .014*(y-cy-ry*.7)),
          pin*h*.014*(x-cx), pin*hair, swayX, swayY, actor];
        break;
      }
      vertices.push(u,v,...weights);
    }
    const mesh = new Float32Array(vertices);
    meshes.set(key, mesh);
    return mesh;
  }
  // One indexed surface. Adjacent triangles share their positions and UVs.
  const vertexSource = `attribute vec2 uv;
    attribute vec4 weights;
    attribute vec2 sway;
    attribute float actor;
    uniform vec4 crop;
    uniform vec4 beats[5];
    varying mediump vec2 texCoord;
    void main() {
      vec4 b = beats[int(actor)];
      vec2 shift = sway*b.w + vec2(weights.y*b.y + weights.w*b.z*3.8,
                        -weights.x*b.x*5.5 + weights.z*b.y + weights.w*b.z*.85);
      vec2 p = (uv + shift/vec2(960.,640.))*crop.xy + crop.zw;
      gl_Position = vec4(2.*p.x-1., 1.-2.*p.y, 0., 1.);
      texCoord = uv;
    }`;
  const fragmentSource = `precision mediump float;
    uniform sampler2D picture;
    varying mediump vec2 texCoord;
    void main() { gl_FragColor = texture2D(picture, texCoord); }`;

  function renderer(canvas) {
    const gl = canvas.getContext('webgl', {alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'low-power'});
    if (!gl) throw new Error('WebGL unavailable');
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const vertices = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    for (const [name,count,offset] of [['uv',2,0],['weights',4,2],['sway',2,6],['actor',1,8]]) {
      const loc = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, count, gl.FLOAT, false, 36, offset*4);
    }
    const indices = [];
    for (let j=0; j<rows; j++) for (let i=0; i<columns; i++) {
      const a = j*(columns+1)+i, b = a+columns+1;
      indices.push(a,b,a+1,a+1,b,b+1);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
    const crop = gl.getUniformLocation(program, 'crop'), beats = gl.getUniformLocation(program, 'beats[0]');
    const values = new Float32Array(20);
    let seed = 0, persons = 0;
    return {
      load(key, image) {
        gl.bufferData(gl.ARRAY_BUFFER, meshFor(key), gl.STATIC_DRAW);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
        seed = Object.keys(rigs).indexOf(key)*1.37;
        persons = rigs[key].length;
      },
      fit(art, image) {
        const {width:w,height:h} = art.getBoundingClientRect();
        if (!w || !h) return;
        const density = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(380000/(w*h)));
        const cw = Math.max(1,Math.round(w*density)), ch = Math.max(1,Math.round(h*density));
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
        gl.viewport(0,0,cw,ch);
        const s = Math.max(w/image.naturalWidth,h/image.naturalHeight);
        const sx = image.naturalWidth*s/w, sy = image.naturalHeight*s/h;
        const [x,y] = getComputedStyle(image).objectPosition.split(' ').map(parseFloat);
        gl.uniform4f(crop,sx,sy,(1-sx)*x/100,(1-sy)*y/100);
      },
      draw(time, look) {
        for (let i=0; i<persons; i++) {
          const p = seed+i*2.41, t = time*(1+.045*Math.sin(p+.5));
          values[i*4] = .83*Math.sin(t*1.31+p) + .17*Math.sin(t*2.62+p*2-.38);
          values[i*4+1] = .74*Math.sin(t*.91+p+.6) + .17*Math.sin(t*1.74+p) + .4*look;
          values[i*4+2] = .66*Math.sin(t*.91+p-.22) + .34*Math.sin(t*2.17+p+1.2);
          values[i*4+3] = .92*Math.sin(t*1.48+i*1.9) + .08*Math.sin(t*2.65+p);
        }
        gl.uniform4fv(beats,values);
        gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      },
    };
  }

  // file: pages cannot upload file-origin images as GL textures in some browsers.
  // Only the local edition loads the same image bytes from a classic script.
  let offlinePack;
  async function sourceFor(image, key) {
    await image.decode();
    if (location.protocol !== 'file:') return image;
    offlinePack ??= new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = new URL('assets/portrait-offline.js',fromScript).href;
      script.onload = () => resolve(window.arxivPortraitTextures);
      script.onerror = reject;
      document.head.append(script);
    });
    const sources = await offlinePack;
    const local = new Image();
    local.src = sources[key];
    await local.decode();
    return local;
  }

  window.createPortraitMotion = () => {
    if (!window.IntersectionObserver || !window.ResizeObserver) return null;
    const canvas = document.createElement('canvas');
    canvas.className = 'portrait-mesh';
    canvas.setAttribute('aria-hidden','true');
    const visible = new Set(), failed = new Set();
    let active = null, ready = false, gpu, enabled = false, paused = false, unavailable = false;
    let raf = 0, timer = 0, clock = 0, last = 0, look = 0, targetLook = 0;
    function stop() {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      raf = timer = last = 0;
    }
    function frame(now) {
      raf = 0;
      if (!ready || !enabled || paused) return;
      const dt = last ? Math.min(.12,(now-last)/1000) : 0;
      last = now;
      clock += dt;
      look += (targetLook-look)*(1-Math.exp(-dt*6));
      gpu.draw(clock,look);
      if (!active.hasAttribute('data-mesh-ready')) active.setAttribute('data-mesh-ready','');
      timer = setTimeout(() => { timer = 0; raf = requestAnimationFrame(frame); }, 1000/24-5);
    }
    function resume() {
      if (ready && enabled && !paused && !raf && !timer) raf = requestAnimationFrame(frame);
    }
    const resize = new ResizeObserver(() => {
      if (ready && active) gpu.fit(active,active.querySelector('img'));
    });
    let revision = 0;
    function detach() {
      revision++;
      stop();
      if (active) active.removeAttribute('data-mesh-ready');
      canvas.remove();
      resize.disconnect();
      active = null;
      ready = false;
      clock = look = targetLook = 0;
    }
    async function attach(art) {
      detach();
      if (!art) return;
      active = art;
      const ticket = revision, key = art.dataset.character, image = art.querySelector('img');
      try {
        const source = await sourceFor(image,key);
        if (ticket !== revision) return;
        if (!gpu) {
          try { gpu = renderer(canvas); }
          catch (error) { unavailable = true; throw error; }
        }
        gpu.load(key,source);
        art.append(canvas);
        gpu.fit(art,image);
        resize.observe(art);
        ready = true;
        resume();
      } catch {
        if (ticket !== revision) return;
        failed.add(art);
        detach();
        choose();
      }
    }
    function choose() {
      if (!enabled || unavailable) { if (active) detach(); return; }
      if (paused) return;
      let best = null, score = -1;
      for (const art of visible) {
        if (failed.has(art)) continue;
        const card = art.classList.contains('topic-art');
        const pointed = art.matches(':hover') || (card && art.parentElement.matches(':focus-visible'));
        const box = art.getBoundingClientRect();
        const height = Math.max(0,Math.min(innerHeight,box.bottom)-Math.max(0,box.top));
        if (height < 12) continue;
        const centerDistance = Math.abs((box.top+box.bottom)/2-innerHeight/2) / innerHeight;
        const rank = (pointed ? 3 : 0) + (card ? 0 : 1) + height/box.height - .15*centerDistance;
        if (rank > score) { score = rank; best = art; }
      }
      if (best !== active) attach(best);
      else resume();
    }
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      unavailable = true;
      detach();
    });
    canvas.addEventListener('webglcontextrestored', () => { gpu = null; unavailable = false; choose(); });
    const observer = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      choose();
    },{threshold:[0,.2,.6,1]});
    for (const art of document.querySelectorAll('[data-character]')) {
      if (!Object.hasOwn(rigs,art.dataset.character)) continue;
      observer.observe(art);
      for (const event of ['pointerenter','pointerleave']) art.addEventListener(event,choose);
      if (art.classList.contains('topic-art')) {
        for (const event of ['focus','blur']) art.parentElement.addEventListener(event,choose);
      }
      art.addEventListener('pointermove', event => {
        if (art !== active || paused || event.pointerType !== 'mouse') return;
        const box = art.getBoundingClientRect();
        targetLook = Math.max(-1, Math.min(1, 2*(event.clientX-box.left)/box.width-1));
      }, {passive:true});
      art.addEventListener('pointerleave', () => { if (art === active) targetLook = 0; });
    }
    return { sync(on,scrolling) { enabled = on; paused = scrolling; if (paused) stop(); choose(); } };
  };
})();
