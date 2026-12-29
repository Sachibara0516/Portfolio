/** Wine satin behind the page: one full-screen fragment shader, drawn at reduced resolution. */
const vertex = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const fragment = `precision highp float;
uniform vec2 size;uniform float time;uniform vec2 light;uniform float shift;uniform float scroll;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cloth(vec2 p){
  vec2 q=vec2(noise(p*.9+vec2(time*.05,0.)),noise(p*.9+vec2(5.2,time*.04)));
  float a=noise(p*.75+q*1.9+vec2(0.,time*.03));
  float folds=sin((p.x*1.1+p.y*.75+q.x*3.+a*2.6)*2.6)*.5+.5;
  return folds*.62+a*.5+noise(p*2.1+q*2.)*.12;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*size)/size.y;
  vec2 p=uv*1.35+vec2(0.,-scroll);
  float e=.012,h=cloth(p);
  vec3 n=normalize(vec3(h-cloth(p+vec2(e,0.)),h-cloth(p+vec2(0.,e)),e*1.9));
  vec3 l=normalize(vec3(light*vec2(.7,.6)+vec2(-.25,.45),.72));
  float diffuse=max(dot(n,l),0.);
  float sheen=pow(max(dot(n,normalize(l+vec3(0,0,1))),0.),16.);
  vec3 deep=mix(vec3(.105,.018,.05),vec3(.085,.02,.075),shift);
  vec3 wine=mix(vec3(.36,.07,.17),vec3(.31,.075,.215),shift);
  vec3 c=mix(deep,wine,smoothstep(.05,1.,diffuse)*(.35+.65*h));
  c+=vec3(.62,.27,.33)*sheen*.26;
  c*=1.-.42*dot(uv*vec2(.62,.9),uv);
  c+=(hash(gl_FragCoord.xy+time)-.5)*.012;
  gl_FragColor=vec4(c,1.);
}`;

export function satin(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(['size', 'time', 'light', 'shift', 'scroll'].map((name) => [name, gl.getUniformLocation(program, name)]));

  return {
    resize(width: number, height: number) {
      const scale = Math.min(0.6, 900 / Math.max(width, height));
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.size, canvas.width, canvas.height);
    },
    draw(time: number, light: { x: number; y: number }, shift: number, scroll: number) {
      gl.uniform1f(at.time, time);
      gl.uniform2f(at.light, light.x, light.y);
      gl.uniform1f(at.shift, shift);
      gl.uniform1f(at.scroll, scroll);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
