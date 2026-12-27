// Anatomical cross-sections. Rings follow the coronal and sagittal outlines in a common 1254-unit space.
// A ring is [height from crown, x start, x end, posterior depth, anterior depth].
function createAthlete(textures) {
  const group = new T.Group()
  const vertexShader = `
 attribute vec2 contour;
 attribute float muscle;
 uniform float chosenZone;
 varying vec2 edge;
 varying vec3 pos;
 varying vec3 n;
 varying float glow;
 void main(){
   pos=position;
   edge=contour;
   n=normalMatrix*normal;
   glow=abs(muscle-chosenZone)<0.2 && chosenZone>0.0?1.:0.;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
  const fragmentShader = `
 uniform sampler2D faceMap;
 uniform sampler2D backMap;
 uniform sampler2D flankMap;
 uniform float sideView;
 uniform float light;
 uniform float fade;
 varying vec2 edge;
 varying vec3 pos;
 varying vec3 n;
 varying float glow;
 void main(){
  float y=627.-pos.y;
  vec3 norm=normalize(n);
  float x=pos.x;
  vec2 uv=vec2(0.,1.-y/1254.);
  vec4 a=texture2D(faceMap,vec2(.5+x*.99/572.,uv.y));
  vec4 b=texture2D(backMap,vec2(.5-x*.991/572.,uv.y));
  vec4 c=texture2D(flankMap,vec2((pos.z+116.)/260.,uv.y));
  vec4 f=mix(b,a,smoothstep(-.10,.10,edge.x));
  float k=abs(edge.x);
  float sideWeight=1.-smoothstep(.20+.27*sideView,.60+.25*sideView,k);
  sideWeight*=edge.y;
  float mid=mix(0.35,0.11,smoothstep(495.,530.,y)-smoothstep(715.,755.,y)+smoothstep(1090.,1130.,y));
  mid=mix(mid,.12,1.-smoothstep(28.,55.,y));
  float wa=(1.-sideWeight)*smoothstep(.52,.98,f.a);
  float wb=sideWeight*smoothstep(.52,.98,c.a);
  float fill=max(0.,1.-wa-wb);
  float coverC=fill*smoothstep(.65,.97,c.a)*edge.y;
  float coverF=(fill-coverC)*smoothstep(.65,.97,f.a);
  vec3 base=f.rgb*(wa+coverF)+c.rgb*(wb+coverC)+vec3(mid)*(fill-coverC-coverF);
  float rim=pow(1.-clamp(abs(norm.z),0.,1.),3.);
  vec3 lights=vec3(.86,.95,1.)*.125*rim + vec3(.52,.73,.11)*rim*max(norm.x,0.)*.29;
  float key=clamp(dot(norm,normalize(vec3(-.6,.6,.78))),-.75,1.);
  vec3 color=base*(.96+.12*key)+lights;
  color=mix(color,vec3(.69,.98,.27)*(.26+base.r*.96),smoothstep(.15,.83,glow)*fade*.9);
  gl_FragColor=vec4(color,1.);
 }`
  const uniforms = {
    faceMap: { value: textures[0] },
    backMap: { value: textures[1] },
    flankMap: { value: textures[2] },
    sideView: { value: 0 },
    chosenZone: { value: 0 },
    fade: { value: 0 },
    light: { value: 1 },
  }
  const material = new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: T.DoubleSide })
  const keys = ['', ...Object.keys(zones)]
  const ring = (profile, detail, part, s = 1, step = 5) => {
    const v = [],
      idx = [],
      contour = [],
      muscles = []
    const gauss = (x, w) => Math.exp(-((x / w) ** 2))
    const profileAt = (row, k, f) => {
      const a = profile[Math.max(0, row - 1)][k],
        b = profile[row][k],
        c = profile[row + 1][k],
        d = profile[Math.min(row + 2, profile.length - 1)][k]
      return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
    }
    let rows = 0
    for (let i = 0; i < profile.length - 1; i++) {
      const y0 = profile[i][0],
        y1 = profile[i + 1][0],
        count = Math.max(2, Math.ceil((y1 - y0) / step))
      for (let j = 0; j < count + Number(i === profile.length - 2); j++) {
        const t = j / count,
          y = y0 + (y1 - y0) * t
        const [l, r, back, front] = [1, 2, 3, 4].map((k) => profileAt(i, k, t))
        for (let k = 0; k < detail; k++) {
          const a = (2 * Math.PI * k) / detail,
            u = Math.sin(a),
            w = Math.cos(a)
          let x = (r + l) / 2 + ((r - l) * u) / 2,
            z = (front + back) / 2 + ((front - back) * w) / 2
          let m = '',
            blend = 1
          const ax = Math.abs(x)
          if (part === 'head') {
            if (w > 0) {
              const ridge = gauss(y - 108, 9) * 13 + gauss(y - 99, 21) * 6
              z += ridge * (gauss(x, 9) - 1) * w
              z +=
                (-5 * gauss(y - 91, 7) * gauss(ax - 19, 13) + 3 * gauss(y - 110, 9) * gauss(ax - 29, 16)) * w
            }
          }
          if (part === 'body') {
            if (y < 218 || (!(w >= 0) && y < 320 && ax < (316 - y) * 0.77)) m = 'traps'
            else if (y < 341 && w >= 0) m = 'chest'
            else if (y <= 511 && w >= 0) m = 'abs'
            else if (y < 425 && w < 0) m = 'lats'
            else if (y < 510 && w < 0) m = 'lumbar'
            else if (w < 0) m = 'glutes'
            if (y < 196 || (w >= 0 && y < 226) || y > 650) m = ''
            if (w > 0) {
              z += w * (10 * gauss(ax - 65, 50) * gauss(y - 303, 38) - 8 * gauss(x, 8) * gauss(y - 296, 50))
              z +=
                w *
                (gauss(ax - 31, 23) *
                  (6 * gauss(y - 357, 14) + 6 * gauss(y - 387, 15) + 6 * gauss(y - 423, 18)) -
                  4 * gauss(x, 5) * gauss(y - 400, 58))
            } else z += 7 * gauss(x, 7) * gauss(y - 354, 117)
            blend = y < 217 ? 1 : y < 500 ? 0.12 : 0
          }
          if (part === 'arm') {
            m =
              y < 308
                ? w > 0
                  ? 'frontD'
                  : 'rearD'
                : y < 421
                  ? w > -0.03
                    ? 'biceps'
                    : 'triceps'
                  : y < 582
                    ? 'forearms'
                    : ''
            if (y > 305 && y < 418) z += w * gauss(y - 347, 37) * 3
          }
          if (part === 'leg') {
            if (y < 682) m = w < 0 ? 'glutes' : 'quad'
            else if (y < 861) m = w < 0 ? 'hams' : 'quad'
            else if (y < 1098) m = 'calves'
            blend = y < 720 ? 0 : 1
            if (y > 1100) x += (z - 275) * 0.13 * Math.min(1, (y - 1100) / 70)
            if (y < 692 && u < -0.5 && w > 0) z += 6
          }
          if (part === 'finger') blend = 0.78
          v.push(x * s, 627 - y, z - 295)
          contour.push(w, blend)
          muscles.push(Math.max(0, keys.indexOf(m)))
          if (rows > 0) {
            const a = rows * detail + k,
              b = rows * detail + ((k + 1) % detail)
            if (s > 0) idx.push(a - detail, a, b, b, b - detail, a - detail)
            else idx.push(a - detail, b, a, b, a - detail, b - detail)
          }
        }
        rows++
      }
    }
    const geom = new T.BufferGeometry()
    geom.setIndex(idx)
    geom.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    geom.setAttribute('contour', new T.Float32BufferAttribute(contour, 2))
    geom.setAttribute('muscle', new T.Float32BufferAttribute(muscles, 1))
    geom.computeVertexNormals()
    const mesh = new T.Mesh(geom, material)
    mesh.name = part
    group.add(mesh)
  }
  const center = (profile, detail, part, step) =>
    ring(
      profile.map(([y, w, a, b]) => [y, -w, w, a, b]),
      detail,
      part,
      1,
      step,
    )
  center(
    [
      [6, 0.1, 296, 297],
      [10, 23, 261, 340],
      [19, 41, 245, 356],
      [38, 50, 231, 362],
      [56, 53, 225, 360],
      [74, 53, 226, 370],
      [85, 51, 230, 371],
      [94, 51, 234, 376],
      [107, 49, 241, 388],
      [115, 47, 245, 380],
      [122, 44, 253, 377],
      [130, 42, 266, 377],
      [143, 38, 280, 376],
      [154, 31, 302, 378],
      [162, 20, 326, 372],
      [166, 1, 352, 353],
    ],
    80,
    'head',
    2.8,
  )
  center(
    [
      [100, 22, 260, 307],
      [137, 41, 248, 339],
      [172, 45, 245, 335],
      [196, 86, 220, 326],
      [214, 120, 212, 329],
      [236, 137, 206, 348],
      [267, 131, 197, 374],
      [303, 121, 193, 393],
      [327, 124, 199, 390],
      [341, 127, 202, 384],
      [362, 123, 206, 392],
      [397, 106, 220, 388],
      [428, 98, 235, 384],
      [463, 102, 241, 385],
      [500, 98, 238, 381],
      [514, 107, 230, 385],
      [537, 116, 219, 388],
      [565, 126, 207, 388],
      [609, 134, 206, 389],
      [631, 120, 210, 387],
      [657, 98, 234, 373],
      [664, 71, 251, 355],
      [672, 15, 279, 330],
      [675, 0, 295, 296],
    ],
    96,
    'body',
    4.5,
  )
  for (const s of [-1, 1]) {
    ring(
      [
        [88, 48, 50, 283, 304],
        [96, 46, 59, 279, 309],
        [108, 47, 59, 284, 308],
        [122, 44, 54, 293, 307],
        [126, 47, 48, 300, 301],
      ],
      20,
      'ear',
      s,
      3,
    )
    ring(
      [
        [217, 127, 129, 275, 277],
        [223, 112, 151, 248, 307],
        [239, 104, 168, 228, 331],
        [264, 105, 182, 214, 341],
        [287, 115, 187, 218, 329],
        [312, 118, 188, 220, 322],
        [342, 124, 204, 217, 323],
        [374, 137, 213, 225, 320],
        [405, 150, 221, 238, 309],
        [428, 162, 233, 246, 316],
        [450, 169, 244, 251, 323],
        [479, 175, 252, 252, 326],
        [510, 186, 258, 259, 327],
        [551, 211, 264, 277, 332],
        [581, 225, 270, 292, 339],
        [596, 223, 269, 297, 342],
        [621, 214, 276, 293, 354],
        [643, 221, 277, 295, 358],
        [657, 229, 276, 295, 359],
        [660, 246, 261, 307, 349],
      ],
      48,
      'arm',
      s,
      4,
    )
    for (const [xd, zd, len] of [
      [267, 303, 45],
      [259, 319, 57],
      [250, 334, 50],
      [238, 349, 38],
    ]) {
      ring(
        [
          [638, xd - 8, xd + 8, zd - 10, zd + 10],
          [663, xd - 7, xd + 7, zd - 8, zd + 9],
          [650 + len, xd - 15, xd - 1, zd - 7, zd + 7],
          [655 + len, xd - 11, xd - 10, zd, zd + 1],
        ],
        16,
        'finger',
        s,
        4,
      )
    }
    ring(
      [
        [608, 219, 232, 339, 349],
        [630, 214, 231, 344, 360],
        [660, 213, 228, 344, 357],
        [667, 218, 222, 347, 350],
      ],
      20,
      'finger',
      s,
    )
    ring(
      [
        [525, 67, 70, 297, 298],
        [553, 17, 116, 241, 371],
        [590, 0, 132, 211, 384],
        [632, 0, 140, 214, 390],
        [677, 1, 146, 224, 390],
        [706, 6, 149, 225, 386],
        [727, 10, 148, 227, 382],
        [737, 14, 144, 230, 375],
        [761, 22, 140, 233, 368],
        [807, 33, 130, 243, 352],
        [835, 44, 130, 249, 351],
        [860, 53, 134, 250, 343],
        [875, 60, 137, 246, 336],
        [916, 56, 151, 230, 326],
        [950, 54, 153, 222, 325],
        [980, 59, 149, 226, 321],
        [1004, 72, 148, 232, 317],
        [1042, 83, 147, 236, 310],
        [1105, 92, 140, 244, 306],
        [1122, 91, 143, 245, 309],
        [1141, 89, 145, 244, 320],
        [1163, 86, 150, 234, 342],
        [1186, 85, 157, 231, 375],
        [1198, 86, 161, 229, 412],
        [1214, 87, 171, 225, 425],
        [1234, 88, 176, 223, 419],
        [1240, 94, 160, 240, 395],
        [1243, 118, 121, 270, 299],
      ],
      52,
      'leg',
      s,
      4.7,
    )
  }
  return { group, uniforms, keys }
}
