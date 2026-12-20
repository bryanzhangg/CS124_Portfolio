import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { W, H, outline, tin, legend, surface, line, ring, box } from "./silk";
import { padRadius } from "./geometry";
import { motion } from "../../scroll";

// Small studio reflection map, with two long strip lights and a soft overhead source.
function lightStudio(renderer) {
  const w = 384,
    h = 192,
    buffer = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const lon = (x / w - 0.5) * Math.PI * 2,
        lat = (y / h - 0.5) * Math.PI;
      const X = Math.cos(lon) * Math.cos(lat),
        Y = Math.sin(lat),
        Z = Math.sin(lon) * Math.cos(lat);
      const q = (y * w + x) * 4;
      const lobe = (x, y, z, p) => Math.pow(Math.max(0, (X * x + Y * y + Z * z) / Math.hypot(x, y, z)), p);
      const base =
        0.038 +
        0.17 * (Y + 1) +
        1.25 * lobe(-0.7, 1, 0.45, 6) +
        0.54 * lobe(0.5, 0.12, 1, 7) +
        1.15 * lobe(-0.095, 0.13, 1, 42);
      const high =
        Z > 0
          ? 5.2 *
            Math.exp(-Math.pow((Y - 0.51 - 0.18 * X) * 22, 2)) *
            Math.exp(-Math.pow((X + 0.36) * 1.7, 6))
          : 0;
      const cool =
        (Z > -0.1
          ? 7 * Math.exp(-Math.pow((X + 0.84) * 30, 2)) * Math.exp(-Math.pow((Y - 0.02) * 2.3, 8))
          : 0) +
        4 * lobe(0.87, -0.29, 0.6, 45);
      const warm = 6 * lobe(0.98, 0.48, -0.38, 36) + 1.8 * lobe(-0.2, -0.92, 0.2, 12);
      buffer[q] = base + high + cool * 0.81 + warm;
      buffer[q + 1] = base + high + cool * 0.9 + warm * 0.83;
      buffer[q + 2] = base * 1.04 + high * 0.98 + cool + warm * 0.67;
      buffer[q + 3] = 1;
    }
  const image = new T.DataTexture(buffer, w, h, T.RGBAFormat, T.FloatType);
  image.mapping = T.EquirectangularReflectionMapping;
  image.needsUpdate = true;
  const pmrem = new T.PMREMGenerator(renderer);
  const output = pmrem.fromEquirectangular(image);
  image.dispose();
  pmrem.dispose();
  return output;
}
export function createScene(host, layout, trackMarkers) {
  const gl = host.querySelector("canvas") || document.createElement("canvas");
  host.prepend(gl);
  const renderer = new T.WebGLRenderer({
    canvas: gl,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(19, 1, 100, 8000);
  const object = new T.Group(),
    rig = new T.Group();
  scene.add(rig);
  rig.add(object);
  const studio = lightStudio(renderer);
  scene.environment = studio.texture;
  camera.position.z = 3440;
  const key = new T.DirectionalLight(0xfffbf4, 1.78),
    rim = new T.DirectionalLight(0xe4ebff, 1.1);
  key.position.set(-4, 6, 8);
  rim.position.set(6, -3, 4);
  scene.add(key, rim, new T.HemisphereLight(0xfffcf5, 0x777e85, 0.55));
  const alloy = (color, metalness, roughness, envMapIntensity = 1, extra = {}) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity, ...extra });
  const epoxy = alloy(0x151517, 0.07, 0.56, 0.49),
    plastic = alloy(0x08090a, 0.02, 0.43, 0.46);
  const tin = alloy(0xbabbbd, 0.82, 0.25, 1.15),
    solder = alloy(0x888a8c, 0.84, 0.34, 1.03),
    gold = alloy(0xd4a656, 0.83, 0.24, 1.14);
  const darkTin = alloy(0x757877, 0.78, 0.26),
    ceramic = alloy(0x62605b, 0.18, 0.41),
    ferrite = alloy(0x303132, 0.29, 0.58, 0.68);
  const steel = alloy(0x9da3a7, 0.87, 0.32, 0.84),
    plating = alloy(0xbbc1c9, 0.88, 0.22, 0.79);
  const shadow = alloy(0x050608, 0.02, 0.92, 0.07),
    copper = alloy(0xad682f, 0.72, 0.32);
  const core = alloy(0x39352c, 0.21, 0.51),
    coat = alloy(0x17191a, 0.25, 0.41);
  const texture = (canvas, color = true) => {
    const t = new T.CanvasTexture(canvas);
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (color) t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  const mask = texture(layout.mask),
    height = texture(layout.relief, false),
    occlusion = texture(layout.occlusion, false);
  const board = alloy(0xffffff, 0.17, 0.4, 0.49, {
    map: mask,
    bumpMap: height,
    bumpScale: 1.24,
    alphaTest: 0.48,
  });
  // Keep the silk diffuse, with shallow relief and a satin reflection on the solder mask.
  const reflection = new T.Vector2(0, 0);
  board.onBeforeCompile = (shader) => {
    shader.uniforms.reflection = { value: reflection };
    shader.uniforms.contactShadow = { value: occlusion };
    shader.fragmentShader =
      "uniform sampler2D contactShadow; uniform vec2 reflection;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      float contact = texture2D(contactShadow, vMapUv).r;
      float printed = smoothstep(.09,.5,diffuseColor.g);
      vec2 st=vMapUv-vec2(.5);
      float u=st.x*.91-st.y*.41+reflection.x*.135+reflection.y*.069;
      float h=texture2D(bumpMap,vMapUv).r;
      float striation=fract(sin(floor(vMapUv.y*2700.)*.173)*4429.7);
      float soft=exp(-pow(abs(u+.234)*5.1,2.));
      float lineLight=exp(-pow(abs(u+.265)*14.,2.));
      float edge=exp(-pow(abs(u-.469)*8.1,2.));
      float micro=fract(sin(dot(vMapUv,vec2(104.321,612.54)))*321544.32);
      float shine=(soft*.019+lineLight*.013+edge*.014)*(.838+.17*striation+.15*micro);
      vec3 steel=vec3(.93,.991,1.05)*shine*(1.+max(0.,h-.38)*2.);
      outgoingLight = (totalDiffuse + totalSpecular * mix(.116,.23,printed)+steel*(1.-printed)) * mix(.042,1.,contact);
      #include <opaque_fragment>`,
      );
  };
  // Moulded resin and stamped sheet metal have different grain and reflectance.
  function finish(m, spec, grain, brushed = false) {
    m.customProgramCacheKey = () => [spec, grain, brushed].join("-");
    m.onBeforeCompile = (shader) => {
      shader.uniforms.studioMotion = { value: reflection };
      shader.vertexShader =
        "varying vec3 vPart;\n" +
        shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvPart=position;");
      shader.fragmentShader =
        "uniform vec2 studioMotion; varying vec3 vPart;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        vec3 p=fract(vPart*vec3(.1031,.1137,.0973));
        p+=dot(p,p.yzx+33.33);
        float noiseVal=fract((p.x+p.y)*p.z)-.5;
        outgoingLight = (totalDiffuse + totalSpecular * ${spec}) * (1.+noiseVal * ${grain});
        ${
          m === epoxy || m === ferrite
            ? `
          // A soft reflection on the resin and a distinct highlight on the chamfer.
          vec3 source=normalize(vec3(-.6+studioMotion.x*.35,.87+studioMotion.y*.32,.35));
          float bevel=smoothstep(.01,.4,1.-normal.z);
          float sweep=vPart.x*.009-vPart.y*.007+studioMotion.x*.42-.23*studioMotion.y;
          float glint=pow(max(dot(normal,source),0.),3.3);
          outgoingLight*=1.-bevel*.56;
          outgoingLight+=vec3(.93,.96,1.)*(bevel*.098*glint+(.014+.004*noiseVal)*exp(-pow(abs(sweep+.64)*1.36,2.))*(1.-bevel));`
            : ""
        }
        ${
          brushed
            ? `
          float strip = sin(vPart.y*.022-vPart.x*.034+vViewPosition.x*.0024);
          float lathe = fract(sin(floor(vPart.y*2.5)*15.453)*410.72);
          outgoingLight *= .76+.27*strip+.09*lathe;`
            : ""
        }
        #include <opaque_fragment>`,
        );
    };
  }
  finish(epoxy, 0.348, 0.34);
  finish(plastic, 0.21, 0.28);
  finish(ferrite, 0.34, 0.32);
  finish(tin, 0.84, 0.12, true);
  finish(solder, 0.91, 0.13);
  finish(steel, 0.78, 0.13, true);
  // Anisotropic bands follow the virtual softboxes as the board tips.
  plating.onBeforeCompile = (shader) => {
    shader.uniforms.pointer = { value: reflection };
    shader.vertexShader =
      "varying vec3 vMetal;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvMetal=position;");
    shader.fragmentShader =
      "uniform vec2 pointer; varying vec3 vMetal;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      float phase=dot(vViewPosition.xy,vec2(.045,-.025))+pointer.x*4.2+pointer.y*2.9;
      float wave=.5+.5*sin(phase);
      float shine=pow(wave,7.0);
      float lathe=sin(length(vMetal)*3.21)*.045;
      vec3 base=vec3(.122,.13,.146)*(.82+.67*wave+lathe);
      outgoingLight=base+totalSpecular*.28+vec3(.84,.87,.91)*shine*.72;
      #include <opaque_fragment>`,
      );
  };
  const movable = { switch: new T.Group(), header: new T.Group() };
  object.add(movable.switch, movable.header);
  const originalPortrait = layout.portrait;
  let groupName = "";
  const geometries = new Map(),
    groups = new Map();
  function geometry(key, fn) {
    if (!geometries.has(key)) geometries.set(key, fn());
    return geometries.get(key);
  }
  function place(shape, m, x, y, z, turn = 0, rx = 0, ry = 0) {
    const k = groupName + shape.uuid + m.uuid;
    if (!groups.has(k)) groups.set(k, { shape, m, groupName, transforms: [] });
    const a = new T.Object3D();
    a.position.set(x - W / 2, H / 2 - y, z);
    a.rotation.set(rx, ry, turn, "ZXY");
    a.updateMatrix();
    groups.get(k).transforms.push(a.matrix);
  }
  function slab(x, y, z, w, h, d, m, r = 0.8, a = 0) {
    const key = [w, h, d, r].join("/");
    const shape = geometry(key, () =>
      r
        ? new RoundedBoxGeometry(w, h, d, r > 3 ? 2 : 1, Math.min(r, w * 0.48, h * 0.48, d * 0.48))
        : new T.BoxGeometry(w, h, d),
    );
    place(shape, m, x, y, z, a);
  }
  function cylinder(x, y, z, r, h, m, rt = r, n = 36) {
    const shape = geometry("c" + [r, h, rt, n], () => new T.CylinderGeometry(rt, r, h, n));
    place(shape, m, x, y, z, 0, Math.PI / 2);
  }
  function torus(x, y, z, r, t, m) {
    const shape = geometry("t" + [r, t], () => new T.TorusGeometry(r, t, 8, 56));
    place(shape, m, x, y, z);
  }
  const bodyPath = new T.Shape();
  outline.forEach(([x, y], k) =>
    k ? bodyPath.lineTo(x - W / 2, H / 2 - y) : bodyPath.moveTo(x - W / 2, H / 2 - y),
  );
  bodyPath.closePath();
  for (const [x, y, r] of layout.vias) {
    const annulus = geometry("via" + r, () => new T.RingGeometry(r * 0.62, r, 16));
    place(annulus, plating, x, y, 0.18);
  }
  for (const {
    center: [x, y],
  } of layout.traces) {
    cylinder(x, y, 0.145, 13, 0.2, plating, 12.9);
    torus(x, y, 0.19, 12.8, 0.28, plating);
  }
  const mountRing = new T.RingGeometry(20.2, 32.5, 72);
  const barrel = new T.CylinderGeometry(20.05, 20.05, 15.8, 72, 1, true);
  const bore = alloy(0x95703f, 0.83, 0.29, 0.88, { side: T.DoubleSide });
  for (const [x, y, r] of layout.holes) {
    const cut = new T.Path();
    cut.absarc(x - W / 2, H / 2 - y, r, 0, Math.PI * 2, true);
    bodyPath.holes.push(cut);
    place(mountRing, plating, x, y, 0.15);
    place(barrel, bore, x, y, -7.8, 0, Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        u = x + 27 * Math.cos(a),
        v = y + 27 * Math.sin(a);
      cylinder(u, v, 0.3, 2.4, 0.32, shadow, 2.4, 14);
      torus(u, v, 0.42, 2.61, 0.56, plating);
    }
    torus(x, y, 0.48, r + 0.65, 1.4, gold);
    torus(x, y, 0.27, 32.2, 0.88, plating);
  }
  const substrate = new T.ExtrudeGeometry(bodyPath, {
    depth: 14,
    bevelThickness: 0.62,
    bevelSize: 0.62,
    bevelSegments: 2,
    curveSegments: 32,
  });
  place(substrate, core, W / 2, H / 2, -15.1);
  const laminate = new T.ExtrudeGeometry(bodyPath, { depth: 2.1, bevelEnabled: false, curveSegments: 32 });
  place(laminate, coat, W / 2, H / 2, -2.2);
  place(laminate, coat, W / 2, H / 2, -16);
  place(new T.PlaneGeometry(W, H), board, W / 2, H / 2, 0.04);
  // Bent gull-wing lead, with a vertical web, a knee and a flat solder toe.
  function lead(px, py, a, len, width, h) {
    const shape = geometry("leg" + [len, width, h], () => {
      const s = new T.Shape(),
        d = Math.min(width * 0.41, 1.55);
      s.moveTo(-3, h);
      s.lineTo(len * 0.26, h);
      s.quadraticCurveTo(len * 0.43, h, len * 0.46, h - 2);
      s.lineTo(len * 0.57, 3.7);
      s.quadraticCurveTo(len * 0.59, 2.3, len * 0.73, 2.3);
      s.lineTo(len, 2.3);
      s.lineTo(len, 2.3 - d);
      s.lineTo(len * 0.66, 2.3 - d);
      s.quadraticCurveTo(len * 0.51, 2.3 - d, len * 0.48, 3.3);
      s.lineTo(len * 0.38, h - d - 1);
      s.quadraticCurveTo(len * 0.36, h - d, len * 0.26, h - d);
      s.lineTo(-3, h - d);
      s.closePath();
      const geo = new T.ExtrudeGeometry(s, {
        depth: width * 0.82,
        bevelEnabled: true,
        bevelSize: 0.24,
        bevelThickness: 0.24,
        bevelSegments: 1,
        curveSegments: 3,
      });
      geo.translate(0, 0, -width * 0.41);
      geo.rotateX(Math.PI / 2);
      return geo;
    });
    place(shape, tin, px, py, 0, a);
    const cs = Math.cos(a),
      sn = Math.sin(a);
    slab(px + cs * len * 0.79, py - sn * len * 0.79, 0.94, len * 0.82, width * 1.38, 1.85, solder, 0.73, a);
  }
  function ic({ x, y, w, h, z, n, pitch, foot, type }) {
    const qfn = type === "qfn",
      low = type === "so";
    if (type === "lqfp") {
      // A moulded, chamfered lid and a recessed parting seam catch grazing light.
      slab(x, y, z * 0.28, w, h, z * 0.49, plastic, 3.8);
      slab(x, y, z * 0.53, w - 2, h - 2, 2.1, ferrite, 1);
      const a = w / 2 - 6,
        b = h / 2 - 6;
      const lid = new T.Shape();
      lid.moveTo(-a + 9, b);
      lid.lineTo(a - 1, b);
      lid.lineTo(a, b - 1);
      lid.lineTo(a, -b + 1);
      lid.lineTo(a - 1, -b);
      lid.lineTo(-a + 1, -b);
      lid.lineTo(-a, -b + 1);
      lid.lineTo(-a, b - 9);
      lid.closePath();
      const top = new T.ExtrudeGeometry(lid, {
        depth: z * 0.4,
        bevelThickness: 4,
        bevelSize: 5.25,
        bevelSegments: 3,
      });
      place(top, epoxy, x, y, z * 1.035 - z * 0.4 - 4);
    } else {
      slab(x, y, z * 0.49, w, h, z * 0.77, plastic, 2);
      slab(x, y, z * 0.72, w * 0.978, h * 0.978, z * 0.63, epoxy, Math.min(4, z * 0.27));
    }
    const dot = type === "lqfp" ? 6.4 : 3.5;
    cylinder(
      x + (low && x < 500 ? 1 : -1) * (w / 2 - dot * 2.4),
      y + (low && x < 500 ? 1 : -1) * (h / 2 - dot * 2.4),
      z * 1.036,
      dot,
      0.32,
      shadow,
    );
    torus(
      x + (low && x < 500 ? 1 : -1) * (w / 2 - dot * 2.4),
      y + (low && x < 500 ? 1 : -1) * (h / 2 - dot * 2.4),
      z * 1.036,
      dot,
      0.65,
      ferrite,
    );
    for (let a = 0; a < (low ? 2 : 4); a++) {
      const side = [0, Math.PI, Math.PI / 2, -Math.PI / 2][a],
        cs = Math.round(Math.cos(side)),
        sn = Math.round(Math.sin(side));
      for (let j = 0; j < n; j++) {
        const t = (j - (n - 1) * 0.5) * pitch;
        const u = x + (cs * w) / 2 + sn * t,
          v = y - (sn * h) / 2 + cs * t;
        if (qfn) slab(u + cs * 2.6, v - sn * 2.6, 1.7, 8, 5, 3.2, tin, 0.7, side);
        else lead(u, v, side, foot, pitch * (pitch > 12 ? 0.405 : 0.49), z * 0.58);
      }
    }
  }
  function component({ x, y, w, h, z, vertical, type }) {
    const turn = vertical ? Math.PI / 2 : 0,
      l = vertical ? h : w,
      b = vertical ? w : h;
    slab(x, y, z / 2, l * 0.83, b * 0.97, z, type === "cap" ? ceramic : epoxy, 1, turn);
    for (const sign of [-1, 1]) {
      const dx = vertical ? 0 : sign * l,
        dy = vertical ? sign * l : 0;
      slab(x + dx * 0.43, y + dy * 0.43, z * 0.51, l * 0.22, b, z * 1.04, tin, 0.95, turn);
      slab(x + dx * 0.51, y + dy * 0.51, 1.1, l * 0.26, b + 1.1, 2.1, solder, 1, turn);
    }
  }
  const lights = [];
  for (const item of layout.parts) {
    const { x, y, w, h, type } = item;
    groupName = type === "switch" ? "switch" : type === "header" && !item.shroud ? "header" : "";
    if (["so", "lqfp", "qfn"].includes(type)) ic(item);
    else if (type === "res" || type === "cap") component(item);
    else if (type === "can") {
      const r = w / 2;
      slab(x, y, 3, w + 3, h + 3, 6, plastic, 2.5);
      cylinder(x, y, 34, r, 59, epoxy);
      cylinder(x, y, 61, r, 6, darkTin, r - 1);
      cylinder(x, y, 65, r - 1, 4, tin, r - 2);
      torus(x, y, 67, r - 4, 1.45, solder);
      cylinder(x, y, 67, r - 6, 1, steel);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + 0.24;
        slab(x + Math.cos(a) * 10, y - Math.sin(a) * 10, 67.63, 20, 0.95, 0.35, darkTin, 0, a);
      }
    } else if (type === "inductor") {
      slab(x, y, 6, w - 5, h - 8, 10, shadow, 4);
      for (const s of [-1, 1]) slab(x + 49 * s, y, 9, 17, 57, 16, darkTin, 2);
      slab(x, y, 12, w, h, 12, ferrite, 4);
      for (let j = 0; j < 4; j++) torus(x, y, 20 + j * 5.4, 49.5, 2.82, copper);
      cylinder(x, y, 26, 44, 31, epoxy);
      slab(x, y, 46, w, h, 16, ferrite, 5);
    } else if (type === "crystal") {
      slab(x, y, 2.4, w + 2, h + 2, 4.8, darkTin, 2);
      slab(x, y, 7.2, w - 5, h - 5, 8, tin, 3.8);
      slab(x, y, 11.35, w - 10, h - 11, 0.4, solder, 0);
    } else if (type === "header") {
      const { n, m, pitch, shroud } = item;
      if (shroud) {
        slab(x, y, 6, w + 8, h + 10, 10, shadow, 1);
        for (const s of [-1, 1]) {
          slab(x + s * (w / 2 + 2), y, 16, 6, h + 8, 32, plastic, 1);
          if (s === -1) slab(x, y - h / 2 - 2, 16, w + 5, 5, 32, epoxy, 1);
          slab(x + s * (w / 4 + 10), y + h / 2 + 2, 16, w / 2 - 17, 5, 32, epoxy, 1);
        }
      }
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const u = x + (i - (n - 1) / 2) * pitch,
            v = y + (j - (m - 1) / 2) * pitch;
          if (!shroud) slab(u, v, 7, pitch - 0.5, pitch - 0.5, 13, plastic, 2);
          slab(u, v, 17, 5.7, 5.7, 34, gold, 0.66);
          slab(u, v, 34, 4.6, 4.6, 2, gold, 0.85);
        }
    } else if (type === "switch") {
      slab(x, y, 6, 76, 76, 12, plastic, 3);
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          slab(x + 43 * s, y + 21 * t, 2.5, 14, 10, 5, solder, 1);
          slab(x + 38 * s, y + 21 * t, 6, 8, 9, 11, tin, 1);
        }
      slab(x, y, 14, 74, 74, 8, steel, 3.5);
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          cylinder(x + 28 * s, y + 28 * t, 18.6, 3.6, 1.8, shadow);
          cylinder(x + 28 * s, y + 28 * t, 19.7, 2.6, 1.4, tin);
        }
      slab(x, y, 18.5, 55, 55, 5, plastic, 2.4);
      slab(x, y, 25, 50, 50, 15, epoxy, 3);
      slab(x, y, 33.4, 47, 47, 6, ferrite, 2.85);
    } else if (type === "usb") {
      // Rolled stainless shell, insulating insert, solder tabs and spring slots.
      slab(x - 11, y, 23, w - 17, h - 15, 43, plastic, 8);
      slab(x, y, 4, w, h, 6, solder, 2.1);
      for (const sign of [-1, 1]) {
        slab(x, y + sign * 79, 28, w, 6.5, 46, tin, 3.15);
        slab(x - 24, y + sign * 85, 5, 28, 13, 9, solder, 2.1);
        slab(x + 39, y + sign * 85, 5, 22, 13, 9, solder, 2.1);
        slab(x - 5, y + sign * 73, 50, w - 10, 16, 10, tin, 4.9);
      }
      slab(x, y, 54, w, h - 19, 5, steel, 2.48);
      slab(x + 17, y, 25, 97, 112, 8, epoxy, 3);
      for (let i = 0; i < 12; i++) {
        slab(x + 22, y + (i - 5.5) * 7.7, 29.2, 63, 3.1, 1.1, gold, 0.5);
        slab(x - 71, y + (i - 5.5) * 7.7, 2, 17, 3.6, 3.7, tin, 0.4);
      }
      for (const s of [-1, 1]) {
        slab(x + 4, y + s * 40, 56.7, 54, 15, 0.65, shadow, 0.3);
        slab(x + 9, y + s * 40, 57.25, 45, 11, 1.1, darkTin, 0.5);
        slab(x - 48, y + s * 55, 56.7, 10, 24, 0.55, plastic, 0.25);
        slab(x + 46, y + s * 54, 56.7, 7, 20, 0.55, darkTin, 0.25);
      }
      slab(x - 6, y, 56.7, 96, 1.6, 0.5, darkTin, 0);
    } else if (type === "led") {
      const lens = alloy(0x995419, 0.25, 0.33, 0.7);
      for (const sign of [-1, 1]) slab(x + sign * 8, y, 3, 6, 11, 6, tin, 0.9);
      slab(x, y, 5, 11, 10, 8, lens, 1.9);
      lights[item.g] = lens;
    }
  }
  for (const { shape, m, transforms, groupName } of groups.values()) {
    const batch = new T.InstancedMesh(shape, m, transforms.length);
    transforms.forEach((matrix, i) => batch.setMatrixAt(i, matrix));
    const parent = groupName ? movable[groupName] : object;
    parent.add(batch);
  }
  const overlay = surface();
  paintSelection(overlay, layout, null);
  const tex = texture(overlay.canvas);
  const highlighting = new T.Mesh(
    new T.PlaneGeometry(W, H),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  highlighting.position.z = 0.45;
  object.add(highlighting);
  const v = new T.Vector3();
  let ax = 0,
    ay = 0,
    goalX = 0,
    goalY = 0,
    frame = 0,
    previous = 0;
  function draw(t) {
    frame = 0;
    const dt = Math.max(1, Math.min(40, t - (previous || t - 16)));
    previous = t;
    const a = motion.matches ? 1 : 1 - Math.exp(-dt / 170);
    ax += (goalX - ax) * a;
    ay += (goalY - ay) * a;
    rig.rotation.set(0.084 * ay, -0.096 * ax, 0);
    reflection.set(ax, ay);
    key.position.set(-4.6 - ax * 2.5, 6 + ay * 1.5, 8);
    renderer.render(scene, camera);
    trackMarkers();
    if (Math.abs(ax - goalX) + Math.abs(ay - goalY) > 0.001) request();
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize(next) {
    if (layout !== next) {
      layout = next;
      mask.image = layout.mask;
      mask.needsUpdate = true;
      height.image = layout.relief;
      height.needsUpdate = true;
      occlusion.image = layout.occlusion;
      occlusion.needsUpdate = true;
    }
    movable.switch.position.x = (Number(layout.portrait) - Number(originalPortrait)) * 713;
    movable.header.position.x = -movable.switch.position.x;
    illuminate(null);
    const w = host.clientWidth,
      h = host.clientHeight;
    renderer.setPixelRatio(Math.min(2, Math.max(1, devicePixelRatio) * 1.25, 2250 / Math.max(w, h)));
    renderer.setSize(w, h, false);
    object.rotation.z = layout.portrait ? -Math.PI / 2 : 0;
    rig.position.set(0, 0, 0);
    camera.aspect = w / h;
    const area = boardSize(w, h, layout.portrait);
    const unitsPerPixel = (layout.portrait ? H : W) / area.width;
    camera.fov = (2 * Math.atan((h * unitsPerPixel) / (2 * camera.position.z)) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    request();
  }
  function position(x, y, z = 0) {
    const r = gl.getBoundingClientRect();
    v.set(x - W / 2, H / 2 - y, z)
      .applyMatrix4(object.matrixWorld)
      .project(camera);
    return [r.left + ((v.x + 1) * r.width) / 2, r.top + ((1 - v.y) * r.height) / 2];
  }
  function illuminate(hit) {
    paintSelection(overlay, layout, hit);
    tex.needsUpdate = true;
    lights.forEach((m, k) => m.emissive.setHex(hit?.g === k ? 0xff8613 : 0x000000));
    request();
  }
  function tilt(u, v) {
    goalX = motion.matches ? 0 : u;
    goalY = motion.matches ? 0 : v;
    request();
  }
  function dispose() {
    cancelAnimationFrame(frame);
    const resources = new Set([mask, height, occlusion, tex, studio]);
    scene.traverse((node) => {
      if (node.geometry) resources.add(node.geometry);
      if (node.material) resources.add(node.material);
      if (node.isInstancedMesh) resources.add(node);
    });
    resources.forEach((resource) => resource.dispose());
    renderer.dispose();
    gl.remove();
  }
  return { resize, position, illuminate, tilt, dispose };
}
export function boardSize(w, h, portrait) {
  const aspect = portrait ? H / W : W / H;
  const width = Math.min(
    w * (portrait ? 0.945 : w < 1000 ? 0.94 : 0.85),
    h * (portrait ? 0.921 : 0.838) * aspect,
    portrait ? 870 : 1710,
  );
  return { width, height: width / aspect };
}
function paintSelection(p, layout, hit) {
  p.clearRect(0, 0, W, H);
  // Navigation captions occupy their own layer, independent of the board silk.
  for (const { g, name, x, y, height, angle } of layout.labels) {
    legend(p, name, x, y, height, { angle, weight: 0.117, color: hit?.g === g ? "#fffef9" : "#dedbd4" });
  }
  if (!hit || !layout.leds[hit.g]) return;
  const [x, y] = layout.leds[hit.g],
    light = p.createRadialGradient(x, y, 2, x, y, 25);
  light.addColorStop(0, "#fff1c7fa");
  light.addColorStop(0.37, "#ff971f80");
  light.addColorStop(1, "#ff861000");
  ring(p, x, y, 25, light);
  const trace = layout.traces.find((t) => t.g === hit.g && t.i === hit.i);
  if (trace) {
    p.save();
    p.shadowColor = "#ff9e2b94";
    p.shadowBlur = 8;
    line(p, trace.pts, "#ffae43ed", 2.7);
    ring(p, ...trace.center, padRadius, "#ffbd6b", 2.25);
    p.restore();
  }
}
export function flatScene(host, layout) {
  const p = surface(),
    layer = surface();
  host.querySelector("canvas")?.remove();
  host.prepend(p.canvas);
  p.canvas.className = "flat";
  const drawn = surface();
  function resize(next) {
    layout = next;
    const portrait = next.portrait,
      b = boardSize(host.clientWidth, host.clientHeight, portrait);
    p.canvas.style.width = (portrait ? b.height : b.width) + "px";
    p.canvas.style.height = (portrait ? b.width : b.height) + "px";
    p.canvas.style.transform = "translate(-50%,-50%) rotate(" + (portrait ? 90 : 0) + "deg)";
    drawn.clearRect(0, 0, W, H);
    drawn.drawImage(next.mask, 0, 0, W, H);
    for (const { x, y, w, h, type, n, pitch, foot, m } of next.parts) {
      if (["lqfp", "qfn", "so"].includes(type)) {
        for (let j = 0; j < n; j++)
          for (const s of [-1, 1]) {
            const t = (j - (n - 1) / 2) * pitch;
            box(drawn, x + (s * (w + foot)) / 2, y + t, foot, pitch * 0.48, tin);
            if (type !== "so") box(drawn, x + t, y + (s * (h + foot)) / 2, pitch * 0.48, foot, tin);
          }
      }
      if (type === "can") {
        ring(drawn, x, y, w / 2, "#111");
        ring(drawn, x, y, w / 2 - 5, tin);
        continue;
      }
      const c = type === "usb" || type === "crystal" ? tin : type === "cap" ? "#696866" : "#242529";
      box(drawn, x, y, w, h, "#090909", 3);
      box(drawn, x, y, w - 1, h - 1, c, 2);
      box(drawn, x, y, w - 2, h - 2, "#ffffff28", 3, 1.3);
      if (type === "led") box(drawn, x, y, 11, 10, "#bb7129", 1.5);
      if (type === "switch") {
        box(drawn, x, y, 74, 74, "#b6b8bc", 3);
        box(drawn, x, y, 55, 55, "#111", 3);
        box(drawn, x, y, 45, 45, "#38383b", 3);
      }
      if (type === "usb") {
        const shine = drawn.createLinearGradient(x - w / 2, y, x + w / 2, y + h * 0.3);
        shine.addColorStop(0, "#89898a");
        shine.addColorStop(0.49, "#deddda");
        shine.addColorStop(1, "#878785");
        box(drawn, x, y, w, h, shine, 4);
        for (const s of [-1, 1]) {
          box(drawn, x + 4, y + s * 40, 51, 15, "#111", 0.5);
          box(drawn, x + 8, y + s * 40, 42, 10, "#767674");
          box(drawn, x - 45, y + s * 53, 9, 23, "#222");
        }
        box(drawn, x, y, w - 6, 1.5, "#525456");
      }
      if (["lqfp", "so", "qfn"].includes(type)) {
        const f = x < 500 ? 1 : -1;
        ring(drawn, x + f * (w / 2 - 11), y + f * (h / 2 - 11), 4.3, "#090a0b");
      }
      if (type === "header")
        for (let i = 0; i < n; i++)
          for (let j = 0; j < m; j++)
            box(drawn, x + (i - (n - 1) / 2) * pitch, y + (j - 0.5) * pitch, 6, 6, "#c7a367");
    }
    illuminate(null);
  }
  function illuminate(t) {
    paintSelection(layer, layout, t);
    p.clearRect(0, 0, W, H);
    p.drawImage(drawn.canvas, 0, 0, W, H);
    p.drawImage(layer.canvas, 0, 0, W, H);
  }
  function position(x, y) {
    const b = p.canvas.getBoundingClientRect(),
      u = x / W,
      v = y / H;
    return [b.left + (layout.portrait ? 1 - v : u) * b.width, b.top + (layout.portrait ? u : v) * b.height];
  }
  return {
    illuminate,
    resize,
    position,
    tilt() {},
    dispose() {
      p.canvas.remove();
    },
  };
}
