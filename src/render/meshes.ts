import { Buffer, BufferUsage, Geometry, Mesh, Shader, UniformGroup, type TextureSource } from 'pixi.js'
const quad = () => new Buffer({ data: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), usage: BufferUsage.VERTEX | BufferUsage.COPY_DST })
const HEAD = `in vec2 aCorner; uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix; out vec2 vUV;`
const FRAG = `in vec2 vUV; uniform sampler2D uTex; uniform vec4 uTint; out vec4 finalColor; void main(){ finalColor = texture(uTex, vUV) * uTint; }`

/** 以實例化方式一次畫出全部輸送帶。每條：畫面 x、y、圖集列 */
export class BeltMesh {
  mesh: Mesh<Geometry, Shader>; private buf: Buffer; private geo: Geometry; private u: UniformGroup
  constructor(tex: TextureSource, ax: number, ay: number) {
    this.buf = new Buffer({ data: new Float32Array(3 * 64), usage: BufferUsage.VERTEX | BufferUsage.COPY_DST })
    this.geo = new Geometry({ attributes: { aCorner: { buffer: quad(), format: 'float32x2' }, aInst: { buffer: this.buf, format: 'float32x3', instance: true, stride: 12, offset: 0 } }, indexBuffer: new Uint16Array([0, 1, 2, 0, 2, 3]), instanceCount: 0 })
    this.u = new UniformGroup({ uFrame: { value: 0, type: 'f32' }, uTint: { value: new Float32Array([1, 1, 1, 1]), type: 'vec4<f32>' } })
    const vertex = `${HEAD} in vec3 aInst; uniform float uFrame; void main(){ vec2 c = aCorner * vec2(148.0,110.0); vec2 p = aInst.xy + (c - vec2(${(ax - 2).toFixed(1)},${(ay - 1).toFixed(1)})) * 0.5; mat3 m = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix; gl_Position = vec4((m * vec3(p,1.0)).xy,0.0,1.0); vUV = (vec2(uFrame*152.0+2.0, aInst.z*112.0+1.0) + c) / vec2(1216.0,1344.0); }`
    this.mesh = new Mesh({ geometry: this.geo, shader: Shader.from({ gl: { vertex, fragment: FRAG }, resources: { uTex: tex, uSampler: tex.style, belt: this.u } }) as never }) as never
    this.mesh.eventMode = 'none'
  }
  set(d: Float32Array, n: number) { this.buf.data = d.length ? d : new Float32Array(3); this.geo.instanceCount = n; this.mesh.visible = n > 0 }
  frame(f: number) { this.u.uniforms.uFrame = f; this.u.update() }
}
/** 全部物品一次畫完。每件：x、y、位移 x、位移 y、種類 */
export class ItemMesh {
  mesh: Mesh<Geometry, Shader>; count = 0; private buf: Buffer; private geo: Geometry; private u: UniformGroup; private arr: Float32Array
  constructor(tex: TextureSource, cap: number) {
    this.arr = new Float32Array(cap * 5); this.buf = new Buffer({ data: this.arr, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST, shrinkToFit: false })
    this.geo = new Geometry({ attributes: { aCorner: { buffer: quad(), format: 'float32x2' }, aPos: { buffer: this.buf, format: 'float32x4', instance: true, stride: 20, offset: 0 }, aType: { buffer: this.buf, format: 'float32', instance: true, stride: 20, offset: 16 } }, indexBuffer: new Uint16Array([0, 1, 2, 0, 2, 3]), instanceCount: 0 })
    this.u = new UniformGroup({ uAlpha: { value: 0, type: 'f32' }, uTint: { value: new Float32Array([1, 1, 1, 1]), type: 'vec4<f32>' } })
    const vertex = `${HEAD} in vec4 aPos; in float aType; uniform float uAlpha; void main(){ vec2 p = aPos.xy + aPos.zw * uAlpha + (aCorner - 0.5) * 24.0 + vec2(0.0,-14.0); mat3 m = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix; gl_Position = vec4((m * vec3(p,1.0)).xy,0.0,1.0); vec2 g = vec2(mod(aType,4.0), floor(aType/4.0+0.01)); vUV = (g * 128.0 + aCorner * 128.0) / 512.0; }`
    this.mesh = new Mesh({ geometry: this.geo, shader: Shader.from({ gl: { vertex, fragment: FRAG }, resources: { uTex: tex, uSampler: tex.style, item: this.u } }) as never }) as never
    this.mesh.eventMode = 'none'
  }
  set(src: Float32Array, n: number) { this.count = n; this.arr.set(n * 5 === src.length ? src : src.subarray(0, n * 5)); this.buf.setDataWithSize(this.arr, Math.max(5, n * 5), true); this.geo.instanceCount = n; this.mesh.visible = n > 0 }
  alpha(a: number) { this.u.uniforms.uAlpha = a; this.u.update() }
}
