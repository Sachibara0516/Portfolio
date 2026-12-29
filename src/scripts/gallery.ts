import { Group, LinearFilter, LinearMipmapLinearFilter, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, Texture, TextureLoader, Vector2, WebGLRenderer } from 'three';

const VIEW = 30;
const vertexShader = `varying vec2 vUv;varying float vShade;uniform vec2 size;uniform float bend;uniform float time;uniform float index;
void main(){vUv=uv;vec3 p=position;p.xy*=size;
  p.z+=-abs(bend)*pow(abs(uv.x-.5)*2.,2.)*90.+bend*sin(uv.y*3.1416)*70.;
  float wave=sin(uv.x*5.+time*1.1+index)*2.5;p.z+=wave;
  vShade=1.-abs(bend)*.18*abs(uv.x-.5)+wave*.004;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const fragmentShader = `varying vec2 vUv;varying float vShade;uniform sampler2D map;uniform vec2 size;uniform float radius;uniform float fade;uniform float shadow;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){vec2 p=(vUv-.5)*size;
  if(shadow>0.){float d=box(p,size*.5-shadow,radius);gl_FragColor=vec4(.05,.01,.03,(1.-smoothstep(-shadow*.6,shadow,d))*.42*fade);return;}
  float d=box(p,size*.5,radius);float a=1.-smoothstep(-1.,.6,d);
  vec4 c=texture2D(map,vUv);c.rgb*=vShade;c.rgb=mix(c.rgb,vec3(1.),(1.-smoothstep(0.,1.6,abs(d+1.)))*.22);
  gl_FragColor=vec4(c.rgb,a*fade);
  #include <colorspace_fragment>
}`;

export function gallery(canvas: HTMLCanvasElement, shots: { main: string; mobile: string }[]) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(VIEW, 1, 10, 9000);
  const plane = new PlaneGeometry(1, 1, 40, 24);
  const loader = new TextureLoader();
  const blank = new Texture();
  const make = (src: string | null) => {
    const material = new ShaderMaterial({ vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest: false, uniforms: { map: { value: blank }, size: { value: new Vector2(1, 1) }, radius: { value: 10 }, bend: { value: 0 }, time: { value: 0 }, fade: { value: 0 }, index: { value: 0 }, shadow: { value: 0 } } });
    const mesh = new Mesh(plane, material);
    mesh.frustumCulled = false;
    if (src) loader.load(src, (texture) => {
      texture.colorSpace = SRGBColorSpace;
      texture.minFilter = LinearMipmapLinearFilter;
      texture.magFilter = LinearFilter;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      material.uniforms.map.value = texture;
      mesh.userData.ready = true;
    });
    return mesh;
  };
  const items = shots.map(({ main, mobile }) => {
    const group = new Group();
    const layers = { ground: make(null), main: make(main), cast: make(null), phone: make(mobile) };
    group.add(layers.ground, layers.main, layers.cast, layers.phone);
    scene.add(group);
    return { group, ...layers };
  });

  let [width, height, wide, w, h] = [1, 1, true, 1, 1];
  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    wide = width > 860;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = height / 2 / Math.tan((VIEW * Math.PI) / 360);
    camera.updateProjectionMatrix();
    w = wide ? Math.min(width * 0.52, height * 1.02) : Math.min(width * 0.76, height * 0.62);
    h = w * (820 / 1280);
    const ph = wide ? h * 0.92 : h * 1.02;
    const pw = ph / 2;
    for (const { ground, main, cast, phone } of items) {
      const set = (mesh: typeof main, x: number, y: number, r: number, shadow = 0) => {
        mesh.material.uniforms.size.value.set(x + shadow * 2, y + shadow * 2);
        mesh.material.uniforms.radius.value = r;
        mesh.material.uniforms.shadow.value = shadow;
      };
      set(ground, w, h, 14, 60);
      set(main, w, h, 12);
      set(cast, pw, ph, 22, 36);
      set(phone, pw, ph, pw * 0.1);
      ground.position.set(12, -34, -20);
      phone.position.set(-w * 0.47, -h * 0.24, 130);
      cast.position.set(-w * 0.47 + 10, -h * 0.24 - 26, 100);
    }
  };

  const render = (time: number, at: number, velocity: number, pointer: { x: number; y: number }) => {
    items.forEach(({ group, ...layers }, i) => {
      const d = i - at;
      group.visible = Math.abs(d) < 1.9;
      if (!group.visible) return;
      group.position.set((wide ? width * 0.185 : width * 0.09) + d * (wide ? width * 0.66 : width * 0.98), (wide ? 6 : height * 0.2) - Math.abs(d) * 30, -Math.abs(d) * 420);
      group.rotation.set((0.5 - pointer.y) * -0.1, -d * 0.62 + (pointer.x - 0.5) * 0.18 - (wide ? 0.13 : 0.06), d * -0.03);
      group.renderOrder = 10 - Math.abs(d);
      Object.values(layers).forEach((mesh, order) => {
        mesh.renderOrder = Math.round((3 - Math.abs(d)) * 10) + order;
        const u = mesh.material.uniforms;
        u.time.value = time;
        u.index.value = i * 1.7;
        u.bend.value = Math.max(-1.6, Math.min(1.6, velocity));
        const loaded = mesh.userData.ready || (order === 0 && layers.main.userData.ready) || (order === 2 && layers.phone.userData.ready) ? 1 : 0;
        // The outgoing project clears quickly: the next one's text takes its place.
        const goal = loaded * (d < 0 ? Math.max(0, 1 - Math.max(0, -d - 0.12) * 2.4) : Math.max(0, 1 - Math.max(0, d - 0.35) * 0.72));
        u.fade.value += (goal - u.fade.value) * 0.14;
      });
    });
    renderer.render(scene, camera);
  };
  return { resize, render };
}
