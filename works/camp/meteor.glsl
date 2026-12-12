// Angular sky coordinates keep the streak fixed above the same mountain range
// for both cameras. Each section of the wake ages from the head's passage.
vec3 meteorLight(vec2 sky, float seconds) {
  const float start = 10.78, flight = 1.88;
  const vec2 origin = vec2(.32, .515), path = vec2(-.59, -.277);
  float lengthRad = length(path);
  vec2 axis = path / lengthRad, normal = vec2(-axis.y, axis.x);
  vec2 local = sky - origin;
  float along = dot(local, axis);
  float u = clamp(along / lengthRad, 0., 1.);
  float bow = .011 * 4. * u * (1. - u);
  float age = seconds - start - u * flight;
  float drift = clamp(age, 0., 1.6) * .0022 * sin(u*10. + age*.72);
  float side = dot(local, normal) - bow - drift;
  float aa = max(fwidth(side), .00036);
  float thickness = .00095 + .0015 * clamp(age, 0., 1.);
  float width = max(aa, thickness);
  float endMask = smoothstep(0., .065, u) * (1. - smoothstep(.89, 1., u));
  float illuminated = smoothstep(-.006, .025, age) * endMask;
  float core = exp(-side*side/(width*width)) * thickness/width;
  float haze = exp(-abs(side)/(.004 + .0025*max(age,0.)));
  float streak = illuminated * exp(-1.23*max(age,0.))*(1.-smoothstep(13.3,14.0,seconds));
  vec3 wakeColor = mix(vec3(1.52,1.42,1.25),vec3(.45,.66,1.05),smoothstep(.08,1.1,age));
  vec3 light = streak * (wakeColor*core + vec3(.20,.29,.49)*haze);

  float progress = clamp((seconds-start)/flight, 0., 1.);
  vec2 head = origin + path*progress + normal*(.044*progress*(1.-progress));
  vec2 offset = sky - head;
  float radius = length(offset);
  float burn = smoothstep(0., .12, progress) * (1.-smoothstep(.86,1.,progress));
  float flarePhase = (progress-.69)/.105;
  float flare = .78 + .65*exp(-flarePhase*flarePhase);
  float nucleus = exp(-radius/.0027) + .18*exp(-radius/.009);
  return light + vec3(2.85,2.15,1.45)*burn*flare*nucleus;
}

// Each selected star has a fixed position and a separate, slow pulse.
vec3 brightStars(vec2 sky, float seconds) {
  const vec2 cell = vec2(.125,.107);
  vec2 id = floor(sky/cell);
  vec3 seed = fract(sin(vec3(dot(id,vec2(73.7,15.3)),dot(id,vec2(23.9,98.1)),
                             dot(id,vec2(41.3,57.7))))*43758.5453);
  vec2 p = (fract(sky/cell)-(.22+.56*seed.xy))*cell;
  float envelope = smoothstep(9.85,10.95,seconds)*(1.-smoothstep(13.26,14.03,seconds));
  float pulse = pow(.5+.5*cos(seconds*(2.1+.9*seed.y)+6.283*seed.x),3.);
  float visible = envelope*smoothstep(.25,.61,seed.z)*smoothstep(.18,.26,sky.y);
  float radius = .0035+.011*pulse;
  vec2 d = abs(p);
  float core = exp(-length(d)/.00165);
  float rays = exp(-d.x/.00065-d.y/radius)+exp(-d.y/.00069-d.x/(radius*.74));
  vec3 tint = mix(vec3(.58,.77,1.),vec3(1.,.81,.63),seed.y);
  return visible*tint*((.34+1.52*pulse)*core+.47*pulse*rays);
}
