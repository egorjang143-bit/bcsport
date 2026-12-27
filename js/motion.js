const trainingStudio = (() => {
  // Studio scale in metres. +Z is the athlete's forward direction.
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
    Y = V(0, 1),
    X = V(1),
    Z = V(0, 0, 1)
  const pt = (p, x = 0, y = 0, z = 0) => p.clone().add(V(x, y, z))
  const at = (p, q, t) => p.clone().lerp(q, t)
  const off = (p, v, d) => p.clone().addScaledVector(v, d)
  const surface = (color, metalness = 0.1, roughness = 0.53) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const silver = surface(0xb2b8be),
    gray = surface(0x747f89),
    dark = surface(0x303641),
    rubber = surface(0x161b23),
    metal = surface(0x808d99, 0.72, 0.28),
    lime = surface(0xb3ed4e),
    stripe = surface(0xe4f6c3)
  let scene, bounds
  const mats = {
    chest: ['pec'],
    back: ['back'],
    lats: ['back'],
    traps: ['trap'],
    lumbar: ['lower'],
    rearD: ['shoulder'],
    frontD: ['shoulder'],
    sideD: ['shoulder'],
    biceps: ['biceps'],
    triceps: ['triceps'],
    abs: ['abs'],
    quad: ['quad'],
    calves: ['calf'],
    hams: ['ham'],
    glutes: ['glutes'],
    forearms: ['forearm'],
    cardio: ['quad', 'calf'],
  }
  const boxGeo = new T.BoxGeometry(),
    roundGeo = new T.SphereGeometry(1, 20, 14),
    cylGeo = new T.CylinderGeometry(1, 1, 1, 32)
  let active = []
  const mat = (tag, base = silver) => (active.includes(tag) ? lime : base)
  function shape(geo, m, c, sz, up) {
    const obj = new T.Mesh(geo, m)
    obj.position.copy(c)
    obj.scale.copy(sz)
    if (up) obj.quaternion.setFromUnitVectors(Y, up.clone().normalize())
    scene.add(obj)
    return obj
  }
  const ball = (p, x, y = x, z = x, m = silver, up) => shape(roundGeo, m, p, V(x, y, z), up)
  const box = (p, x, y, z, m = dark, up) => shape(boxGeo, m, p, V(x, y, z), up)
  function rod(p, q, r, m = metal) {
    return shape(cylGeo, m, at(p, q, 0.5), V(r, p.distanceTo(q), r), q.clone().sub(p))
  }
  function oval(p, q, r, m, rz = r, ext = 0.02) {
    return ball(at(p, q, 0.5), r, p.distanceTo(q) / 2 + ext, rz, m, q.clone().sub(p))
  }
  function cap(p, q, r, m) {
    rod(p, q, r, m)
    ball(p, r, r, r, m)
    ball(q, r, r, r, m)
  }
  function plate(p, r, w) {
    rod(pt(p, -w), pt(p, w), r, rubber)
    rod(pt(p, -w - 0.005), pt(p, w + 0.005), r * 0.81, dark)
    rod(pt(p, -w - 0.009), pt(p, w + 0.009), r * 0.35, metal)
    rod(pt(p, -w - 0.012), pt(p, w + 0.012), r * 0.2, rubber)
  }
  function bar(p, half = 0.8, r = 0.18) {
    rod(pt(p, -half - 0.11), pt(p, half + 0.11), 0.017, metal)
    for (const s of [-1, 1]) {
      const end = pt(p, s * half)
      plate(end, r, 0.044)
      rod(pt(end, s * 0.06), pt(end, s * 0.12), 0.028, metal)
      rod(pt(end, s * 0.06), pt(end, s * 0.07), 0.03, lime)
    }
  }
  function dbell(p, side = false) {
    const dummy = new T.Group()
    const start = scene.children.length
    rod(V(-0.175), V(0.175), 0.016, metal)
    for (const s of [-1, 1]) plate(V(s * 0.114), 0.096, 0.045)
    scene.children.slice(start).forEach((o) => dummy.add(o))
    if (side) dummy.rotation.y = Math.PI / 2
    dummy.position.copy(p)
    scene.add(dummy)
  }
  function bench(y = 0.48, z = 0, len = 1.26) {
    box(V(0, y - 0.045, z), 0.38, 0.09, len, dark)
    box(V(0, y - 0.1, z), 0.32, 0.035, len - 0.05, rubber)
    for (const s of [-1, 1]) {
      const zz = z + s * len * 0.34
      box(V(0, (y - 0.09) / 2, zz), 0.09, y - 0.1, 0.1, metal)
      box(V(0, 0.035, zz), 0.54, 0.07, 0.095, dark)
    }
  }
  function support(p, q, r = 0.05) {
    rod(p, q, r, dark)
    rod(p, at(p, q, 0.2), r + 0.004, metal)
  }
  function roller(pos, w = 0.22, r = 0.076) {
    rod(pt(pos, -w), pt(pos, w), r, rubber)
    rod(pt(pos, -w - 0.01), pt(pos, w + 0.01), 0.026, metal)
  }
  function platform(p, w = 0.65, len = 0.42) {
    box(p, w, 0.12, len, dark)
    box(pt(p, 0, 0.066), w, 0.014, len, gray)
  }
  function foot(p, dir = 0) {
    const fwd = V(0, -Math.sin(dir), Math.cos(dir)),
      up = V(0, Math.cos(dir), Math.sin(dir))
    const center = off(off(p, fwd, 0.059), up, -0.027)
    ball(center, 0.06, 0.062, 0.141, rubber, up)
    ball(off(center, fwd, 0.078), 0.063, 0.044, 0.099, dark, up)
    ball(off(center, up, -0.042), 0.067, 0.023, 0.163, gray, up)
    ball(off(off(center, up, -0.034), fwd, -0.077), 0.064, 0.018, 0.068, lime, up)
    for (let k = 0; k < 3; k++)
      ball(off(off(center, up, 0.047 - k * 0.004), fwd, 0.008 + k * 0.02), 0.047, 0.008, 0.009, gray, up)
  }
  function jersey(H, U, F) {
    // Loft through hip, waist and ribcage profiles.
    const section = [
      [-0.055, 0.132, 0.096],
      [0.045, 0.166, 0.113],
      [0.13, 0.14, 0.101],
      [0.24, 0.146, 0.11],
      [0.36, 0.185, 0.126],
      [0.46, 0.21, 0.128],
      [0.524, 0.218, 0.108],
      [0.56, 0.166, 0.087],
      [0.61, 0.083, 0.063],
    ]
    const a = [],
      indices = []
    for (let i = 0; i < section.length; i++) {
      const [y, rx, rz] = section[i]
      for (let k = 0; k < 32; k++) {
        const theta = (k * Math.PI) / 16
        const v = off(off(pt(H, rx * Math.sin(theta)), U, y), F, rz * Math.cos(theta))
        a.push(...v.toArray())
        const j = i * 32 + k,
          next = i * 32 + ((k + 1) % 32)
        if (i > 0) indices.push(j - 32, next - 32, j, j, next - 32, next)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(a, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    shape(geo, gray, V(), V(1, 1, 1))
    const local = (x, y, z) => off(off(pt(H, x), U, y), F, z)
    for (const s of [-1, 1]) {
      ball(local(0.095 * s, 0.45, 0.083), 0.117, 0.094, 0.069, mat('pec'), U)
      oval(local(0.205 * s, 0.51, 0), local(0.043 * s, 0.613, -0.032), 0.054, mat('trap', gray))
      oval(local(0.142 * s, 0.49, -0.072), local(0.062 * s, 0.236, -0.083), 0.089, mat('back', gray), 0.059)
      oval(local(0.054 * s, 0.325, -0.088), local(0.055 * s, 0.088, -0.079), 0.054, mat('lower', gray), 0.042)
      for (let n = 0; n < 3; n++)
        ball(local(0.04 * s, 0.32 - 0.082 * n, 0.095), 0.052, 0.049, 0.03, mat('abs', silver), U)
      ball(local(0.089 * s, -0.013, -0.064), 0.114, 0.128, 0.097, mat('glutes', dark), U)
    }
    ball(local(0, 0.015, 0), 0.19, 0.139, 0.136, dark, U)
    ball(local(0, 0.09, 0), 0.169, 0.05, 0.13, rubber, U)
    ball(local(0, 0.112, 0), 0.163, 0.015, 0.118, gray, U)
    // Neutral faceless mannequin with a continuous graphite head.
    rod(local(0, 0.566, 0), local(0, 0.722, 0.018), 0.065, gray)
    ball(local(0, 0.77, 0.023), 0.101, 0.132, 0.108, silver, U)
    ball(local(0, 0.719, 0.067), 0.082, 0.091, 0.087, silver, U)
    ball(local(0, 0.744, 0.146), 0.019, 0.025, 0.02, silver, U)
    for (const s of [-1, 1]) ball(local(0.095 * s, 0.743, 0.019), 0.014, 0.033, 0.021, gray, U)
  }
  function joints(a, b, l, dir) {
    const u = b.clone().sub(a).normalize()
    const normal = dir.clone().addScaledVector(u, -dir.dot(u)).normalize()
    return off(at(a, b, 0.5), normal, Math.sqrt(Math.max(0, l * l - a.distanceToSquared(b) / 4)))
  }
  function renderPose(id, tag, phase) {
    const f = (1 - Math.cos(phase * Math.PI * 2)) * 0.5
    const mix = (a, b, t = f) => a + (b - a) * t
    const cycle = phase * Math.PI * 2
    scene = new T.Scene()
    bounds = new T.Box3()
    active = mats[tag] || []
    const backView = ['traps', 'lats', 'rearD', 'triceps', 'glutes', 'hams', 'lumbar'].includes(tag)
    const armView = ['biceps', 'forearms', 'triceps'].includes(tag)
    let cam = V(armView ? 1 : 0.85, 0.32, backView ? -0.83 : 0.85)
    let H = V(0, 1, 0),
      tilt = 0,
      ankle = V(0.119, 0.095, 0.015),
      knee,
      footTilt = 0
    let workoutBench = false,
      barPos = null,
      barSize = 0.73,
      barRadius = 0.171,
      gear = '',
      floor = true,
      seat = false
    let E,
      W,
      shoulderX = 0.228
    const is = (...a) => a.includes(id)
    const sit = () => {
      H = V(0, 0.592, -0.12)
      knee = V(0.133, 0.55, 0.319)
      ankle = V(0.133, 0.096, 0.34)
      seat = true
    }
    const prone = () => {
      H = V(0, 0.176, 0)
      tilt = Math.PI / 2
      knee = V(0.108, 0.106, -0.46)
      ankle = V(0.115, 0.083, -0.91)
    }
    const supine = () => {
      H = V(0, 0.149, 0)
      tilt = -Math.PI / 2
      knee = V(0.132, 0.451, 0.335)
      ankle = V(0.135, 0.095, 0.612)
    }
    if (is(45, 225, 230, 467, 351)) {
      H = V(0, 0.616, 0.237)
      knee = V(0.235, 0.52, 0.634)
      ankle = V(0.26, 0.09, 0.664)
      bench(0.48, -0.092, 1.35)
      tilt = -Math.PI / 2
      cam = V(0.92, 0.56, 0.47)
      if (id === 351) {
        tilt = -1.05
        box(V(0, 0.77, -0.172), 0.37, 1.05, 0.08, dark, V(0, 0.5, -0.866))
      }
    }
    if (is(580, 551)) {
      tilt = mix(1.074, 1.492)
      H = V(0, 0.12 + 0.9 * Math.cos(tilt), 0.9 * Math.sin(tilt) - 0.83)
      if (id === 551) {
        tilt = 1.38 + 0.006 * f
        H.y = 0.12 + 0.9 * Math.cos(tilt)
        H.z = 0
      }
      knee = V(0.112, 0.12 + 0.45 * Math.cos(tilt), H.z - 0.45 * Math.sin(tilt))
      ankle = V(0.116, 0.155, H.z - 0.9 * Math.sin(tilt))
      footTilt = 1.08
      cam = V(1, 0.34, 0.4)
    }
    if (is(48, 81, 616, 65, 96, 233)) {
      cam = V(1, 0.3, 0.49)
      if (id === 81) {
        H = V(0, 0.923, -0.148)
        tilt = 1.02
      }
      if (id === 48) {
        H = V(0, mix(0.655, 1), mix(-0.259, 0))
        tilt = 0.962 * (1 - f)
      }
      if (id === 616) {
        H = V(0, mix(0.89, 1), mix(-0.24, 0))
        tilt = 1.212 * (1 - f)
      }
      if (is(65, 96)) {
        H = V(0, mix(0.988, 0.568), -0.312 * f)
        tilt = 0.526 * f
        ankle = V(0.201, 0.095, 0.016)
      }
      if (id === 233) {
        H = V(0, mix(0.976, 0.544), 0.28 * f)
        ankle = V(0.135, 0.09 + 0.098 * Math.sin(Math.PI * f), mix(0.07, 0.76, Math.min(1, f * 1.42)))
      }
    }
    if (is(247, 638, 566, 649, 648, 643, 659, 422)) {
      sit()
      bench(0.465, -0.32, 0.74)
      if (is(638, 649, 648, 566)) tilt = id === 638 ? 1.22 : 0.58
      if (is(648, 649)) {
        cam = V(0.92, 0.62, 0.48)
        knee.x = 0.21
        ankle.x = 0.21
      }
      if (id === 566) {
        tilt = 0.25
        box(V(0, 0.85, 0.13), 0.71, 0.39, 0.065, dark, V(0, 0.72, -0.7))
        support(V(0, 0.02, 0.135), V(0, 0.85, 0.135))
        cam = V(1, 0.38, 0.51)
      }
      if (is(659, 422)) {
        const up = id === 422 ? f : 1 - f
        const bend = up * 1.555
        ankle = pt(knee, 0, -0.453 * Math.cos(bend), 0.453 * Math.sin(bend))
        footTilt = -1.16 * up
        const dir = id === 422 ? 1 : -1
        const R = pt(
          ankle,
          0,
          0.066 * Math.cos(bend) + dir * 0.099 * Math.sin(bend),
          dir * 0.099 * Math.cos(bend) - 0.066 * Math.sin(bend),
        )
        roller(R, 0.248)
        support(pt(R, 0.248), pt(knee, 0.12), 0.028)
        support(pt(knee, 0.12), V(0.252, 0.03, 0.312), 0.03)
        box(V(0, 0.788, -0.32), 0.39, 0.8, 0.084)
        cam = V(0.911, 0.22, id === 422 ? 0.54 : -0.43)
      }
      if (id === 643) {
        roller(pt(knee, -0.133, mix(0.154, 0.245), -0.073), 0.26)
        ankle.y += 0.096 * f
        knee.y += 0.096 * f
        footTilt = 0.66 * f
      }
    }
    if (id === 424) {
      H = V(0, 0.365, -0.34)
      tilt = -0.81
      ankle = V(0.155, mix(0.667, 0.974), mix(0.124, 0.303))
      knee = joints(pt(H, 0.11), ankle, 0.456, V(0, 1, -1))
      footTilt = -2.31
      box(V(0, 0.645, -0.817), 0.416, 1.08, 0.126, dark, V(0, 0.69, -0.724))
      box(V(0, 0.204, -0.33), 0.458, 0.12, 0.476, dark, V(0, 0.87, -0.46))
      box(V(0, 0.076, -0.251), 0.69, 0.122, 1.84, dark)
      const plate = V(0, ankle.y + 0.115, ankle.z + 0.074)
      box(plate, 0.645, 0.069, 0.535, gray, V(0, 0.7, 0.71))
      for (const s of [-1, 1]) {
        support(V(s * 0.366, 0.089, -0.24), V(s * 0.366, 1.252, 0.911), 0.027)
        roller(pt(plate, 0, -0.045, 0.034), 0.387, 0.037)
      }
      cam = V(1, 0.36, 0.225)
    }
    if (is(641, 629)) {
      H = V(0, 0.164, 0)
      ankle = V(0.15, 0.102, 0.858)
      knee = V(0.145, 0.33, 0.447)
      tilt = -0.17
      cam = V(1, 0.4, 0.59)
      if (id === 629) {
        tilt = -0.46
        knee = V(0.14, 0.462, 0.33)
        ankle.z = 0.626
      }
    }
    if (is(881, 112)) {
      sit()
      bench(0.463, -0.16, 0.5)
      tilt = id === 881 ? -0.2 : 0
    }
    if (is(572, 323, 213)) {
      H = V(0, id === 213 ? mix(1.23, 1.54) : id === 572 ? mix(1.11, 1.59) : 1.074)
      knee = pt(H, 0.113, -0.46)
      ankle = pt(H, 0.115, -0.888, -0.093)
      if (id === 323) {
        let a = 1.57 * f
        knee = pt(H, 0.111, -0.451 * Math.cos(a), 0.451 * Math.sin(a))
        ankle = pt(knee, 0, -0.451 * Math.cos(a - 0.14), 0.451 * Math.sin(a - 0.14))
        footTilt = -1.3 * f
      }
      if (id !== 213) rod(V(-0.75, 2.218, 0.08), V(0.75, 2.218, 0.08), 0.024, metal)
      if (id === 213)
        for (const s of [-1, 1]) {
          rod(V(0.32 * s, 1.469, -0.39), V(0.32 * s, 1.469, 0.39), 0.027, metal)
          support(V(0.32 * s, 0, -0.39), V(0.32 * s, 1.469, -0.39), 0.035)
        }
      if (id === 323) cam = V(0.92, 0.22, 0.46)
    }
    if (id === 495) {
      tilt = 1.28
      H = V(0, 0.975, -0.093)
      ankle = V(0.324, 0.095, -0.02)
      bench(0.486, 0.24, 1.39)
      cam = V(1, 0.53, -0.42)
    }
    if (id === 338) {
      H = V(0, 0.816, -0.024)
      tilt = mix(1.68, 0.8)
      knee = V(0.126, 0.507, -0.35)
      ankle = V(0.113, 0.17, -0.654)
      footTilt = 0.74
      support(V(0, 0.02, -0.64), V(0, 0.632, -0.017), 0.078)
      roller(V(0, 0.654, -0.02), 0.246, 0.114)
      roller(V(0, 0.235, -0.74), 0.24)
      cam = V(1, 0.26, -0.43)
    }
    if (is(305, 820, 460)) {
      prone()
      cam = V(1, 0.46, -0.32)
      if (id === 820) {
        tilt = mix(1.571, 1.42)
        knee.y = mix(0.106, 0.18)
        ankle.y = mix(0.083, 0.252)
      }
      if (id === 305) {
        H = V(0, 0.622, 0)
        knee = V(0.139, 0.102, 0)
        ankle = V(0.14, 0.077, -0.46)
        tilt = 1.555
      }
      if (id === 460) {
        H.y = 0.66
        knee.y = 0.57
        ankle.y = 0.534
        bench(0.488, 0.245, 1.35)
        const bend = 1.45 * f - 0.068
        ankle = pt(knee, 0, 0.45 * Math.sin(bend), -0.45 * Math.cos(bend))
        footTilt = -1.33 * f
        const R = V(
          0,
          knee.y + 0.39 * Math.sin(bend) + 0.118 * Math.cos(bend),
          knee.z - 0.39 * Math.cos(bend) + 0.118 * Math.sin(bend),
        )
        roller(R)
        support(pt(R, -0.26), V(-0.26, 0.59, -0.455), 0.033)
        support(V(-0.26, 0.59, -0.455), V(-0.26, 0, -0.455), 0.035)
      }
    }
    if (is(192, 111, 702, 53, 277)) {
      supine()
      cam = V(1, 0.37, 0.31)
      if (id === 192) tilt = mix(-Math.PI / 2, -1.178)
      if (is(111, 702)) {
        H.y = mix(0.149, 0.445)
        tilt = mix(-1.571, -2.094)
        knee.y = mix(0.454, 0.52)
        knee.z = mix(0.335, 0.433)
        ankle.z = 0.55
      }
      if (id === 53) {
        bench(0.43, -0.675, 0.43)
        H.y = mix(0.312, 0.576)
        tilt = mix(-1.081, -1.57)
        knee.z = 0.416
        knee.y = 0.526
        ankle.z = 0.562
        barPos = V(0, H.y + 0.16, 0.018)
      }
      if (id === 277) {
        H.y = 0.615
        bench(0.476, -0.402, 1.21)
        const a = 1.426 * f
        knee = V(0.12, 0.615 + 0.448 * Math.sin(a), 0.448 * Math.cos(a))
        ankle = pt(knee, 0, 0.444 * Math.sin(a - 0.054), 0.444 * Math.cos(a - 0.054))
        footTilt = a
      }
    }
    if (is(770, 772)) {
      platform(V(0, 0.05, 0.134), 0.598, 0.163)
      H.y += 0.112 + 0.098 * f
      ankle.y += 0.112 + 0.098 * f
      footTilt = 0.708 * f
      cam = V(1, 0.26, -0.52)
      if (id === 770) {
        for (const s of [-1, 1]) {
          box(V(0.207 * s, H.y + 0.664, 0.027), 0.157, 0.112, 0.366)
          support(V(0.29 * s, 0, 0.348), V(0.29 * s, 2.08, 0.348), 0.035)
          rod(V(0.204 * s, H.y + 0.674, 0.09), V(0.318 * s, H.y + 0.674, 0.348), 0.04, metal)
        }
      }
    }
    if (id === 628) {
      platform(V(0, 0.048, 0), 0.689, 1.94)
      H.y = 1.098 + 0.047 * Math.sin(2 * cycle)
      tilt = 0.132
      cam = V(1, 0.24, 0.56)
      for (const s of [-1, 1]) support(V(0.345 * s, 0.08, 0.834), V(0.345 * s, 1.264, 0.694), 0.028)
      box(V(0, 1.298, 0.693), 0.71, 0.105, 0.23)
    }
    if (id === 90) {
      H = V(0, 1.021, -0.11)
      tilt = 0.563
      cam = V(1, 0.19, 0.276)
      box(V(0, 0.886, -0.11), 0.234, 0.07, 0.26)
      support(V(0, 0.02, 0.123), V(0, 0.874, -0.111))
      support(V(0, 0.03, 0.412), V(0, 1.316, 0.614))
      roller(V(0, 1.313, 0.61), 0.3, 0.024)
      roller(V(0, 0.439, 0.271), 0.094, 0.262)
      platform(V(0, 0.047, 0.165), 0.462, 0.97)
    }
    if (is(61, 248)) H.y += 0.008 * f
    const U = V(0, Math.cos(tilt), Math.sin(tilt)),
      F = V(0, -Math.sin(tilt), Math.cos(tilt))
    const body = (x, y, z) => off(off(pt(H, x), U, y), F, z)
    jersey(H, U, F)
    // Turn the rib cage and shoulders around the spine while the pelvis stays planted.
    const twist = id === 629 ? mix(0.62, -0.62) : 0
    if (twist) {
      const swivel = (p) => p.sub(H).applyAxisAngle(U, twist).add(H)
      const shell = scene.children.find(
        (o) => o.isMesh && o.geometry !== roundGeo && o.geometry !== boxGeo && o.geometry !== cylGeo,
      )
      const vertices = shell.geometry.attributes.position
      for (let j = 0; j < vertices.count; j++) {
        const point = V().fromBufferAttribute(vertices, j).sub(H)
        point.applyAxisAngle(U, twist * Math.max(0, Math.min(1, (point.dot(U) - 0.1) / 0.32))).add(H)
        vertices.setXYZ(j, point.x, point.y, point.z)
      }
      for (const node of scene.children) {
        if (node === shell || node.position.clone().sub(H).dot(U) < 0.13) continue
        swivel(node.position)
        node.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(U, twist))
      }
    }
    for (const s of [1, -1]) {
      const mir = (p) => V(s * p.x, p.y, p.z)
      const hip = pt(H, 0.106 * s)
      let K = knee ? mir(knee) : null,
        A = mir(ankle),
        D = footTilt
      if (!K) K = joints(hip, A, 0.455, Z)
      if (id === 233 && s === -1) {
        A = V(-0.14, mix(0.095, 0.167, f), mix(0.015, -0.154, f))
        K = joints(hip, A, 0.455, Z)
        D = 1.19 * f
      }
      if (id === 495 && s === -1) {
        K = V(-0.12, 0.572, -0.094)
        A = V(-0.117, 0.559, -0.512)
      }
      if (id === 702 && s === 1) {
        K = pt(hip, 0, 0.343, 0.285)
        A = pt(hip, 0, 0.659, 0.586)
        D = -0.79
      }
      if (id === 305 && s === 1) {
        const a = f * 1.563
        K = pt(hip, 0, -0.461 * Math.cos(a), -0.461 * Math.sin(a))
        A = pt(K, 0, 0.437 * Math.sin(a), -0.437 * Math.cos(a))
        D = -1.62 * f
      }
      if (id === 628) {
        const a = cycle + (s === 1 ? 0 : Math.PI),
          swing = 0.27 + 0.57 * Math.sin(a)
        K = pt(hip, 0, -0.453 * Math.cos(swing), 0.453 * Math.sin(swing))
        const tail = swing - 0.29 - 0.98 * Math.max(0, Math.cos(a))
        A = pt(K, 0, -0.451 * Math.cos(tail), 0.451 * Math.sin(tail))
        D = Math.max(0.05, -tail * 0.83)
      }
      if (id === 90) {
        const phi = cycle + (s === 1 ? 0 : Math.PI)
        A = V(0.143 * s, 0.437 + 0.163 * Math.cos(phi), 0.271 + 0.163 * Math.sin(phi))
        K = joints(hip, A, 0.46, Z)
        rod(A, V(0.14 * s, 0.437, 0.271), 0.024, metal)
      }
      bounds.expandByPoint(A)
      bounds.expandByPoint(K)
      cap(hip, at(hip, K, 0.554), 0.103, dark)
      const thigh = K.clone().sub(hip).normalize()
      const anterior = V(0, thigh.z, -thigh.y).normalize()
      oval(
        off(at(hip, K, 0.142), anterior, 0.04),
        off(at(hip, K, 0.875), anterior, 0.039),
        0.095,
        mat('quad', gray),
        0.075,
      )
      oval(
        off(at(hip, K, 0.144), anterior, -0.053),
        off(at(hip, K, 0.829), anterior, -0.059),
        0.084,
        mat('ham', dark),
        0.058,
      )
      cap(at(hip, K, 0.56), K, 0.072, gray)
      ball(K, 0.076, 0.079, 0.075, gray)
      cap(K, A, 0.047, dark)
      oval(K, at(K, A, 0.87), 0.064, gray)
      oval(at(K, A, 0.085), at(K, A, 0.56), 0.078, mat('calf', gray))
      rod(at(K, A, 0.68), at(K, A, 0.72), 0.059, rubber)
      rod(at(K, A, 0.75), at(K, A, 0.78), 0.056, silver)
      foot(A, D)
      const S = body(0.226 * s, 0.517 + (is(61, 248) ? 0.068 * f : 0), 0.008)
      if (twist) S.sub(H).applyAxisAngle(U, twist).add(H)
      W = pt(S, 0.042 * s, -0.624, 0.038)
      E = at(S, W, 0.51)
      let dumb = false,
        vertical = false
      const local = (x, u, v) => off(off(pt(S, x * s), U, u), F, v)
      const pos = (x, y, z) => V(s * x, y, z)
      const barGrip = (x, y, z) => {
        W = pos(x, y, z)
        barPos = V(0, y, z)
      }
      if (is(45, 225, 351, 230)) {
        if (id === 230) {
          const a = mix(-0.11, 1.36)
          E = local(0.314 * Math.sin(a), -0.041, 0.314 * Math.cos(a))
          W = local(0.618 * Math.sin(a - 0.07), -0.072, 0.618 * Math.cos(a - 0.07))
        } else if (id === 351) {
          W = pt(S, mix(0.183, -0.074) * s, mix(0.117, 0.618), mix(0.07, 0.024))
          E = joints(S, W, 0.315, V(0.84 * s, -0.6, 0.245))
        } else {
          W = local(mix(id === 45 ? 0.166 : -0.072, 0.167), mix(-0.037, -0.093), mix(0.619, 0.208))
          E = joints(S, W, 0.324, local(0.52, -0.65, -0.42).sub(S))
        }
        if (id === 45) barPos = V(0, W.y, W.z)
        else dumb = true
        vertical = id === 230
      }
      if (id === 467) {
        E = local(0, 0.038, 0.314)
        const a = 1.93 * (1 - f)
        W = local(-0.05, 0.038 + 0.315 * Math.sin(a), 0.314 + 0.315 * Math.cos(a))
        barPos = V(0, W.y, W.z)
        barSize = 0.506
        barRadius = 0.1
      }
      if (is(580, 551)) {
        W = id === 551 ? pt(S, 0.02 * s, 0.042 - S.y, 0.392) : pos(0.325, 0.044, 0.522)
        E = id === 551 ? pos(0.26, 0.067, 0.516) : joints(S, W, 0.313, V(0.45 * s, 0, -1))
      }
      if (is(65, 96)) {
        W = body(0.358 * s, 0.554, -0.048)
        E = body(0.412 * s, 0.284, -0.12)
        if (id === 65) barPos = body(0, 0.589, -0.067)
        else {
          E = local(-0.03, 0, 0.303)
          W = local(-0.076, 0, 0.616)
        }
      }
      if (id === 48) {
        barGrip(0.285, Math.max(0.213, S.y - 0.612), mix(0.155, 0.166))
        barRadius = 0.21
        E = at(S, W, 0.5)
        cam = V(1, 0.223, 0.48)
      }
      if (id === 616) {
        barGrip(0.298, S.y - 0.618, mix(0.206, 0.166))
        E = at(S, W, 0.5)
      }
      if (id === 81) {
        barGrip(0.308, mix(0.554, 1.019), mix(0.277, 0.208))
        E = joints(S, W, 0.318, V(0.21 * s, 0.1, -1))
      }
      if (is(61, 248, 772, 233)) {
        if (id === 61) {
          W.z = 0.16
          barPos = V(0, W.y, W.z)
        } else {
          dumb = true
          vertical = true
          W.x = s * 0.312
        }
        E = at(S, W, 0.52)
      }
      if (is(572, 323, 213)) {
        W = id === 213 ? pos(0.32, 1.469, 0.079) : pos(id === 572 ? 0.406 : 0.266, 2.218, 0.08)
        E = joints(S, W, 0.326, id === 213 ? V(0, 0, -1) : V(0.72 * s, -1, 0.21))
      }
      if (id === 881) {
        W = pos(0.471, mix(1.681, 1.125), mix(-0.128, 0.112))
        E = joints(S, W, 0.333, V(0.6 * s, -1, -0.28))
        rod(V(-0.65, W.y, W.z), V(0.65, W.y, W.z), 0.018, metal)
        rod(V(0, W.y, W.z), V(0, 1.98, -0.079), 0.008, gray)
      }
      if (id === 641) {
        W = pos(0.092, 0.527, mix(0.52, 0.163))
        E = joints(S, W, 0.326, V(0.14 * s, -0.57, -1))
        rod(V(0, 0.527, W.z), V(0, 0.331, 1.089), 0.008, gray)
        roller(V(0, 0.527, W.z), 0.136, 0.022)
      }
      if (id === 495) {
        if (s === 1) {
          W = at(pt(S, 0.054, -0.62, 0.02), local(0.05, -0.206, 0.224), f)
          E = joints(S, W, 0.321, V(0.23, -0.14, -1))
          dumb = vertical = true
        } else {
          W = V(-0.11, 0.53, 0.521)
          E = at(S, W, 0.52)
        }
      }
      if (is(338, 192)) {
        W = body(-0.095 * s, 0.452, 0.177)
        E = body(0.284 * s, 0.262, 0.172)
      }
      if (id === 820) {
        E = local(0.014, 0.314, 0)
        W = local(0.012, 0.618, 0)
      }
      if (is(790, 247)) {
        W = local(mix(0.186, 0.083), mix(0.028, 0.61), mix(0.177, 0.038) + 0.05 * Math.sin(f * Math.PI))
        E = joints(S, W, 0.322, V(s, -0.7, 0.32))
        if (id === 790) barPos = V(0, W.y, W.z)
        else dumb = true
      }
      if (is(682, 294, 638)) {
        const x =
          id === 294 ? (s === 1 ? Math.max(0, Math.sin(cycle)) ** 2 : Math.min(0, Math.sin(cycle)) ** 2) : f
        const a = 1.485 * x + 0.064
        if (id === 294) {
          E = local(0.025, -0.318 * Math.cos(a), 0.318 * Math.sin(a))
          W = local(0.015, -0.615 * Math.cos(a), 0.615 * Math.sin(a))
        } else {
          const path = (d) => pt(S, s * d * Math.sin(a), -d * Math.cos(a), d * 0.088)
          E = path(0.314)
          W = path(0.613)
          if (id === 638) {
            W.y -= 0.101 * x
            E.y += 0.051 * x
          }
        }
        dumb = true
        vertical = id !== 294
      }
      if (id === 270) {
        W = local(mix(-0.164, 0.081), mix(0.054, 0.182), mix(0.609, 0.104))
        E = joints(S, W, 0.324, V(0.96 * s, -0.37, -0.35))
        const hub = V(0, 1.67, W.z + 0.252)
        rod(W, hub, 0.018, rubber)
        rod(hub, V(0, 1.69, 1.297), 0.009, metal)
      }
      if (is(46, 227, 9, 597, 566)) {
        const bent =
          id === 9 ? (s === 1 ? Math.max(0, Math.sin(cycle)) ** 2 : Math.min(0, Math.sin(cycle)) ** 2) : f
        E = id === 566 ? pos(0.238, 0.865, 0.235) : local(0.02, -0.312, 0.027)
        const a = mix(0.4, 2.44, bent)
        W = pt(E, -0.038 * s, -0.319 * Math.cos(a), 0.319 * Math.sin(a))
        if (id === 566) {
          let p = mix(0.96, 2.744, bent)
          W = pt(E, -0.013 * s, -0.326 * Math.cos(p), 0.326 * Math.sin(p))
        }
        if (is(46, 597, 566)) {
          barPos = V(0, W.y, W.z)
          barSize = 0.504
          barRadius = 0.111
        } else {
          dumb = true
          vertical = id === 9
        }
      }
      if (id === 847) {
        E = local(0.007, -0.309, 0.045)
        const a = mix(2.018, 0.307)
        W = local(-0.035, -0.309 - 0.318 * Math.cos(a), 0.045 + 0.318 * Math.sin(a))
        roller(V(0, W.y, W.z), 0.248, 0.021)
        rod(V(0, W.y, W.z), V(0, 2.066, 0.514), 0.009, metal)
      }
      if (id === 776) {
        E = local(-0.014, 0.312, 0.008)
        const a = mix(-2.324, 0)
        W = local(-0.157, 0.312 + 0.28 * Math.cos(a), 0.008 + 0.28 * Math.sin(a))
        if (s === 1) {
          const p = V(0, W.y, W.z)
          rod(pt(p, 0, -0.141), pt(p, 0, 0.141), 0.022, metal)
          for (let z of [-1, 1]) rod(pt(p, 0, 0.11 * z), pt(p, 0, 0.176 * z), 0.112, rubber)
        }
      }
      if (is(648, 649)) {
        E = pos(0.202, 0.671, 0.057)
        W = pos(0.207, 0.659, 0.387)
        dumb = true
        const angle = (id === 649 ? 1 : -1) * (f * 2 - 1)
        const grip = pt(W, 0, 0.067 * angle, 0.098 * Math.cos(0.82 * angle))
        oval(W, grip, 0.046, gray)
        dbell(grip)
        dumb = false
      }
      if (id === 112) {
        const a = mix(1.234, -0.201)
        E = local(0.305 * Math.sin(a), 0.002, 0.305 * Math.cos(a))
        W = pt(E, -0.048 * s, 0.032, 0.315)
        rod(pt(W, 0, -0.186), pt(W, 0, 0.236), 0.021, metal)
        rod(pt(W, 0, 0.236), V(W.x, 1.755, -0.203), 0.034, dark)
      }
      if (is(111, 702, 53, 277)) {
        E = body(0.273 * s, 0.23, 0.015)
        W = body(0.257 * s, -0.058, 0.01)
      }
      if (id === 53) {
        W = pt(barPos, 0.334 * s)
        E = joints(S, W, 0.315, V(0.35 * s, -1, 0.3))
      }
      if (id === 629) {
        const a = mix(1, -1)
        W = V(0.413 * Math.sin(a) + 0.034 * s, 0.452, 0.47 * Math.cos(a))
        E = joints(S, W, 0.336, V(0.42 * s, -1, 0))
      }
      if (is(305, 460)) {
        if (id === 305) {
          W = pt(S, 0, -S.y + 0.045, 0.03)
          E = at(S, W, 0.49)
        } else {
          E = local(0.086, 0.192, 0.191)
          W = local(-0.033, 0.405, 0.094)
        }
      }
      if (is(422, 659, 643)) {
        W = pos(0.276, 0.472, -0.016)
        E = at(S, W, 0.5)
      }
      if (id === 424) {
        W = pos(0.276, 0.301, -0.236)
        E = joints(S, W, 0.324, V(0.43 * s, -1, 0))
      }
      if (id === 770) {
        W = pos(0.318, H.y + 0.665, 0.281)
        E = pos(0.364, H.y + 0.34, 0.203)
      }
      if (id === 90) {
        W = pos(0.225, 1.336, 0.608)
        E = joints(S, W, 0.312, V(0.32 * s, -1, 0))
      }
      if (id === 628) {
        const swing = 0.17 - 0.82 * s * Math.sin(cycle)
        E = pt(S, 0.046 * s, -0.309 * Math.cos(swing), 0.309 * Math.sin(swing))
        W = pt(E, -0.055 * s, 0.31 * Math.sin(swing), 0.31 * Math.cos(swing))
      }
      bounds.expandByPoint(W)
      bounds.expandByPoint(E)
      ball(S, 0.103, 0.106, 0.114, mat('shoulder'), U)
      cap(at(S, E, 0.16), E, 0.054, gray)
      oval(off(at(S, E, 0.22), F, 0.026), off(at(S, E, 0.803), F, 0.038), 0.063, mat('biceps'))
      oval(off(at(S, E, 0.135), F, -0.039), off(at(S, E, 0.759), F, -0.036), 0.059, mat('triceps', gray))
      ball(E, 0.062, 0.066, 0.063, gray)
      cap(E, W, 0.04, silver)
      oval(E, at(E, W, 0.727), 0.061, mat('forearm'))
      rod(at(E, W, 0.721), at(E, W, 0.845), 0.048, dark)
      if (is(305, 580, 551)) ball(pt(W, 0, -0.013, 0.046), 0.059, 0.034, 0.106, gray)
      else ball(W, 0.052, 0.059, 0.055, gray)
      if (dumb) dbell(W, vertical)
    }
    if (barPos) {
      bar(barPos, barSize, barRadius)
      bounds.expandByPoint(pt(barPos, barSize, barRadius))
      bounds.expandByPoint(pt(barPos, -barSize, -barRadius))
    }
    bounds.expandByPoint(body(0, 0.914, 0))
    bounds.expandByPoint(H)
    if (is(648, 649)) cam = V(1, 0.55, 0.43)
    if (id === 628) cam = V(1, 0.262, 0.27)
    if (is(192, 111, 277, 702, 53, 580, 551, 820, 460, 305)) cam = V(1, 0.43, 0.306)
    if (id === 638) cam = V(0.79, 0.66, -0.934)
    if (is(294, 46, 9, 227, 597)) cam = V(0.96, 0.313, 0.477)
    if (id === 551) cam = V(1, 0.38, 0.14)
    if (id === 53) cam = V(0.9, 0.427, 0.667)
    return { scene, cam, bounds }
  }

  let renderer,
    shadowMap,
    viewer = null
  function shadowTexture() {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d'),
      g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#000000d6')
    g.addColorStop(1, '#00000000')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
    return new T.CanvasTexture(canvas)
  }
  function studio() {
    if (!renderer) {
      renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
      renderer.setClearColor(0x20242b, 1)
      renderer.setSize(686, 539, false)
      shadowMap = shadowTexture()
    }
    return renderer
  }
  // Sample the articulated motion once. Each primitive type is one instanced draw call.
  function bake(id, tag) {
    const batches = [roundGeo, cylGeo, boxGeo]
    const count = 32,
      frames = [],
      world = new T.Scene()
    const allBounds = new T.Box3()
    let torso, baseCam
    const slots = batches.map((geo) => ({ geo, colors: [] }))
    for (let j = 0; j < count; j++) {
      const snap = renderPose(id, tag, j / count)
      if (!baseCam) baseCam = snap.cam.clone().normalize()
      snap.scene.updateMatrixWorld(true)
      const frame = { matrices: [[], [], []], chest: null }
      snap.scene.traverse((obj) => {
        if (!obj.isMesh) return
        const index = batches.indexOf(obj.geometry)
        if (index < 0) {
          const shape = obj.geometry
          frame.chest = shape.attributes.position.array
          if (!torso) torso = shape
          return
        }
        const arr = frame.matrices[index]
        arr.push(...obj.matrixWorld.elements)
        if (j === 0) slots[index].colors.push(obj.material.color)
        // Fit against the world-space bounds of all key poses, including the equipment.
        if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox()
        allBounds.union(obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld))
      })
      frame.matrices = frame.matrices.map((arr) => new Float32Array(arr))
      frames.push(frame)
    }
    const material = surface(0xffffff, 0.13, 0.52)
    for (const slot of slots) {
      const mesh = new T.InstancedMesh(slot.geo, material, slot.colors.length)
      slot.colors.forEach((v, i) => mesh.setColorAt(i, v))
      slot.mesh = mesh
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      world.add(mesh)
    }
    const torsoMesh = new T.Mesh(torso, gray)
    torsoMesh.frustumCulled = false
    world.add(torsoMesh)
    const sun = (color, intensity, x, y, z) => {
      const l = new T.DirectionalLight(color, intensity)
      l.position.set(x, y, z)
      world.add(l)
    }
    world.add(new T.HemisphereLight(0xeaf0ff, 0x676978, 1.28))
    sun(0xffffff, 2.45, -1, 2.4, 1.1)
    sun(0xc9dfff, 1.06, 2, 0.75, 0.69)
    sun(0xebf5ff, 2.21, -0.4, 0.86, -1)
    const pivot = allBounds.getCenter(V())
    const shadow = new T.Mesh(
      new T.PlaneGeometry(1.7, Math.max(1.7, allBounds.max.z - allBounds.min.z + 0.52)),
      new T.MeshBasicMaterial({ transparent: true, map: shadowMap, depthWrite: false, opacity: 0.75 }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.set(pivot.x, -0.012, pivot.z)
    world.add(shadow)
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 24)
    let zoom = 1
    function fit(yaw) {
      const dir = baseCam.clone().applyAxisAngle(Y, yaw)
      const right = V().crossVectors(Y, dir).normalize(),
        up = V().crossVectors(dir, right).normalize()
      const dim = allBounds.getSize(V()),
        dotAbs = (v) => Math.abs(v.x * dim.x) + Math.abs(v.y * dim.y) + Math.abs(v.z * dim.z)
      const height = Math.max(dotAbs(up), (dotAbs(right) * 11) / 14) * 0.515
      camera.top = height
      camera.bottom = -height
      camera.right = (height * 14) / 11
      camera.left = -camera.right
      camera.zoom = zoom
      camera.updateProjectionMatrix()
      camera.position.copy(pivot).addScaledVector(dir, 8)
      camera.lookAt(pivot)
    }
    function blend(buffer, a, b, t) {
      for (let i = 0; i < buffer.length; i++) buffer[i] = a[i] + (b[i] - a[i]) * t
    }
    function paint(phase, yaw) {
      const n = phase * count,
        idx = Math.floor(n),
        f = n - idx
      const a = frames[idx % count],
        b = frames[(idx + 1) % count]
      for (let i = 0; i < slots.length; i++) {
        const attr = slots[i].mesh.instanceMatrix
        blend(attr.array, a.matrices[i], b.matrices[i], f)
        attr.needsUpdate = true
      }
      blend(torso.attributes.position.array, a.chest, b.chest, f)
      torso.attributes.position.needsUpdate = true
      torso.computeVertexNormals()
      fit(yaw + (id === 551 ? 0.86 * Math.sin(phase * Math.PI * 2) : 0))
      renderer.render(world, camera)
    }
    function release() {
      slots.forEach(({ mesh }) => mesh.dispose())
      shadow.geometry.dispose()
      shadow.material.dispose()
      torso.dispose()
      material.dispose()
      world.clear()
    }
    return { paint, release }
  }
  function end() {
    viewer?.stop()
    viewer = null
  }
  function start(ex) {
    end()
    const demo = $('.demo'),
      controls = $('.playback')
    if (!demo || !controls) return
    const btn = $('.play-pose', controls),
      slider = $('.seek', controls),
      speedBtn = $('.tempo', controls)
    let raf,
      model,
      closed = false,
      playing = !reduceMotion(),
      speed = 1,
      phase = 0,
      frameStart = 0,
      yaw = 0,
      drag = null,
      visible = true
    let observer
    const duration =
      ex.ref === 628
        ? 1550
        : ex.ref === 90
          ? 1750
          : ex.ref === 551
            ? 6200
            : [9, 294].includes(ex.ref)
              ? 4900
              : 3150
    function paint() {
      if (closed || !model) return
      model.paint(phase, yaw)
      slider.value = String(Math.round(1000 * phase))
      slider.style.setProperty('--pos', phase * 100 + '%')
    }
    function tick(ts) {
      if (closed || !playing || !visible || !controls.isConnected) return
      if (!document.hidden && ts - frameStart > 31) {
        if (frameStart) phase = (phase + (Math.min(90, ts - frameStart) / duration) * speed) % 1
        frameStart = ts
        paint()
      }
      raf = requestAnimationFrame(tick)
    }
    function resume() {
      cancelAnimationFrame(raf)
      btn.innerHTML = icon(playing ? 'pause' : 'play')
      btn.setAttribute('aria-label', playing ? 'Приостановить показ' : 'Воспроизвести')
      frameStart = 0
      if (playing && visible && model) raf = requestAnimationFrame(tick)
    }
    btn.onclick = () => {
      playing = !playing
      resume()
    }
    speedBtn.onclick = () => {
      speed = speed === 1 ? 0.5 : speed === 0.5 ? 0.25 : 1
      speedBtn.textContent = String(speed).replace('.', ',') + '×'
    }
    slider.oninput = () => {
      phase = Number(slider.value) / 1000
      playing = false
      resume()
      paint()
    }
    demo.onpointerdown = (e) => {
      if (e.button !== 0 || !e.isPrimary) return
      drag = { id: e.pointerId, x: e.clientX, yaw }
      demo.setPointerCapture(e.pointerId)
    }
    demo.onpointermove = (e) => {
      if (drag?.id !== e.pointerId) return
      yaw = drag.yaw + (e.clientX - drag.x) * 0.014
      paint()
    }
    demo.onpointerup = (e) => {
      if (drag && Math.abs(e.clientX - drag.x) < 6) {
        playing = !playing
        resume()
      }
      drag = null
    }
    demo.onpointercancel = () => {
      drag = null
    }
    const stop = () => {
      closed = true
      cancelAnimationFrame(raf)
      observer?.disconnect()
      model?.release()
      renderer?.domElement.remove()
    }
    viewer = { stop }
    resume()
    requestAnimationFrame(() => {
      if (closed || !controls.isConnected) return
      try {
        const surface = studio()
        model = bake(ex.ref, ex.targets[0])
        demo.append(surface.domElement)
        demo.classList.add('loaded')
        paint()
        observer = new IntersectionObserver((entries) => {
          visible = entries[0].isIntersecting
          resume()
        })
        observer.observe(demo)
        resume()
      } catch (e) {
        stop()
        demo.classList.remove('loaded')
        controls.outerHTML =
          '<div class="seg frames"><button class="on" data-a="frame" data-id="0">Кадр 1</button><button data-a="frame" data-id="1">Кадр 2</button></div>'
        console.warn('3D недоступно', e.message)
      }
    })
  }
  return { start, end }
})()
