import * as T from "three";

// Evaluate transmission on the moving cloth. The inner lamp position is in the
// tent's local space so the warm pool stays put when the camera changes sides.
export function cottonFly(map, lamp, intensity, isDoor = false) {
  const m = new T.MeshStandardMaterial({
    color: "#a48d91",
    roughness: 0.96,
    side: T.DoubleSide,
  });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      textile: { value: map },
      lampLocal: { value: lamp },
      wick: intensity,
      doorway: { value: isDoor ? 1 : 0 },
    });
    shader.vertexShader =
      "varying vec2 sheetUV; varying vec3 sheetPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nsheetPoint=position;sheetUV=uv;",
      );
    shader.fragmentShader =
      "varying vec2 sheetUV; varying vec3 sheetPoint;uniform sampler2D textile;uniform vec3 lampLocal;uniform float wick,doorway;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
        #include <color_fragment>
        float weave=texture2D(textile,vec2(sheetUV.x,mix(1.-sheetUV.y,sheetUV.y,doorway))).r;
        float y=sheetPoint.y;
        float seamDist=abs(fract((sheetPoint.z+1.47)/.98+.5)-.5);
        float seam=(1.-smoothstep(.008,.022,seamDist))*(1.-doorway);
        float hem=max(1.-smoothstep(.012,.045,min(abs(y-.29),abs(y-2.02))),
          doorway*(1.-smoothstep(.32,.35,y+.043*sin(sheetUV.x*5.))));
        float folding=.5+.5*cos(18.*sheetPoint.z+2.8*y+1.9*sin(2.3*y+sheetPoint.z*2.));
        diffuseColor.rgb*=(.57+.57*weave+.11*folding)*(1.-.33*seam-.15*hem);
      `,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `
        #include <emissivemap_fragment>
        vec3 delta=sheetPoint-lampLocal;
        vec3 spread=delta*vec3(.79,1.24,1.16);
        float halo=exp(-dot(spread,spread)*1.17);
        float broad=exp(-dot(delta*vec3(.57,.77,.65),delta*vec3(.57,.77,.65)));
        float shadow=1.-.54*(1.-smoothstep(.013,.058,abs(sheetPoint.z-(.87-.22*y))));
        float density=shadow*(1.-.48*seam)*(1.-.39*hem)*(.59+.37*weave+.13*folding);
        float thin=doorway*texture2D(textile,sheetUV).r;
        float through=mix(.76,1.20,doorway)+2.9*smoothstep(.59,.92,thin);
        totalEmissiveRadiance+=wick*density*through*(vec3(1.23,.41,.068)*halo+vec3(.25,.055,.012)*broad);
      `,
        );
  };
  return m;
}
