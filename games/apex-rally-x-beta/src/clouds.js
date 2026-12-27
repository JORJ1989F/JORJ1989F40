// Apex Rally Beta: clouds with a lit side and a shaded side, drawn on a dome over the sky. Each point of cloud looks a little way
// towards the sun to see how much cloud is in between; thin edges in front of a low sun glow.
// Produced by Jack Orville Rose Jr
import * as THREE from 'three/webgpu';
import { texture, vec2, vec3, vec4, float, uniform, positionWorld, cameraPosition, normalize, smoothstep, max, dot, pow, exp, mix, time as clock } from 'three/tsl';
import { groundAtlas } from './scenery.js';
export class Clouds {
  constructor() {
    this.cover = uniform(0.4); this.sun = uniform(new THREE.Vector3(0, 1, 0)); this.lit = uniform(new THREE.Color(1, 1, 1)); this.shade = uniform(new THREE.Color(0.4, 0.45, 0.55)); this.haze = uniform(new THREE.Color(0.7, 0.8, 0.9)); this.mesh = null; this.q = -1;
  }
  build(q) {
    if (q === this.q) return this.mesh; this.q = q; if (this.mesh) this.mesh.material.dispose(); const T = groundAtlas(4).detail;
    const d = normalize(positionWorld.sub(cameraPosition)), y = max(d.y, 0.0), P = d.xz.div(y.add(0.13)).mul(0.17).add(vec2(clock.mul(0.0011), clock.mul(0.0005)));
    // big shapes from the slow blotches, billows and wisps from the finer grains
    const f = (p, n) => { let v = texture(T, p.mul(0.31)).a.mul(0.52).add(texture(T, p.mul(0.93).add(vec2(0.31, 0.17))).a.mul(0.27)); v = v.add(texture(T, p.mul(2.7).add(vec2(0.71, 0.43))).a.mul(0.14)); if (n > 1) v = v.add(texture(T, p.mul(7.1)).a.mul(0.07)); else v = v.add(0.035); return v; };
    const n = f(P, q), at = float(0.73).sub(this.cover.mul(0.42)), den = max(n.sub(at), 0).mul(7), a = smoothstep(0.02, 0.62, den);
    const toSun = this.sun.xz.mul(0.05), n2 = f(P.add(toSun), 1), thick = max(n2.sub(at), 0).mul(6).add(den.mul(0.28)), light = exp(thick.mul(-1.15)), mu = max(dot(d, this.sun), 0), edge = pow(mu, 12).mul(a.oneMinus()).mul(2.4);
    let c = mix(this.shade, this.lit, light.clamp(0, 1)).add(this.lit.mul(edge)); const low = smoothstep(0.0, 0.2, d.y); c = mix(this.haze, c, low.mul(0.85).add(0.15));
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false }); m.colorNode = vec4(c, 1); m.opacityNode = a.mul(smoothstep(0.015, 0.13, d.y)).mul(0.96);
    if (!this.mesh) { this.mesh = new THREE.Mesh(new THREE.SphereGeometry(13800, 32, 16, 0, 6.2832, 0, 1.62), m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -4; } else this.mesh.material = m;
    return this.mesh;
  }
}
