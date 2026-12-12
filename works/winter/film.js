import * as T from 'three';

// A small separable highlight pass keeps lanterns local. Linear HDR stays in
// the render target until the final colour conversion, including still export.
export function winterFilm(renderer){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const sceneTarget=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:0});
  const makeSoft=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  const ping=makeSoft(),pong=makeSoft();
  const vert='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const blur=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{source:{value:null},stepSize:{value:new T.Vector2()},extract:{value:1}},
    vertexShader:vert,fragmentShader:`uniform sampler2D source;uniform vec2 stepSize;uniform float extract;varying vec2 v;
    vec3 tap(vec2 p){vec3 c=texture2D(source,p).rgb;float l=dot(c,vec3(.31,.60,.09));float amber=max(0.,c.r-c.b);return c*mix(1.,smoothstep(.27,.93,l+.72*amber)*smoothstep(.04,.49,amber),extract);}
    void main(){vec3 c=tap(v)*.18;for(int i=1;i<=4;i++){float k=float(i);float w=.185*exp(-k*k/10.);
    c+=(tap(v+k*stepSize)+tap(v-k*stepSize))*w;}gl_FragColor=vec4(c,1.);}`});
  const grade=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{beauty:{value:sceneTarget.texture},soft:{value:pong.texture}},
    vertexShader:vert,fragmentShader:`uniform sampler2D beauty;uniform sampler2D soft;varying vec2 v;
    void main(){vec3 c=texture2D(beauty,v).rgb;vec3 bloom=texture2D(soft,v).rgb;
    float warm=smoothstep(.04,.55,c.r-c.b);c*=mix(vec3(.86,.89,1.02),vec3(1.06,.96,.88),warm);c+=bloom*vec3(.48,.32,.20);
    float edge=dot((v-.5)*vec2(1.1,.94),(v-.5)*vec2(1.1,.94));
    float leftBank=(1.-smoothstep(.04,.62,v.x))*(1.-smoothstep(.0,.51,v.y));
    c*=1.-.49*edge-.26*leftBank;
    c=c*(1.08+.13*c)/(1.+.23*c);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`});
  const geometry=new T.PlaneGeometry(2,2),quad=new T.Mesh(geometry,blur);scene.add(quad);
  const size=new T.Vector2();
  return {async prepare(world,view){
    // Match the linear HDR pass so the first frame can reuse these programs.
    renderer.setRenderTarget(sceneTarget);
    try { await renderer.compileAsync(world,view); }
    finally { renderer.setRenderTarget(null); }
  },draw(world,view){
    renderer.getDrawingBufferSize(size);
    const w=Math.max(1,Math.round(size.x*.28)),h=Math.max(1,Math.round(size.y*.28));
    sceneTarget.setSize(size.x,size.y);ping.setSize(w,h);pong.setSize(w,h);
    renderer.info.reset();renderer.setRenderTarget(sceneTarget);renderer.render(world,view);
    quad.material=blur;blur.uniforms.extract.value=1;blur.uniforms.source.value=sceneTarget.texture;
    blur.uniforms.stepSize.value.set(1.60/w,0);renderer.setRenderTarget(ping);renderer.render(scene,camera);
    blur.uniforms.extract.value=0;blur.uniforms.source.value=ping.texture;blur.uniforms.stepSize.value.set(0,1.60/h);
    renderer.setRenderTarget(pong);renderer.render(scene,camera);
    quad.material=grade;renderer.setRenderTarget(null);renderer.render(scene,camera);
  },dispose(){for(const resource of [sceneTarget,ping,pong,geometry,blur,grade])resource.dispose();}};
}

