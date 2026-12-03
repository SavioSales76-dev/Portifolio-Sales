// Renderer WebGL da lista de projetos (OGL).
// Cada imagem é um plano 3D desenhado num <canvas> fixo, sincronizado a cada quadro com a
// posição do <figure> correspondente no DOM (o DOM continua mandando no layout, no SEO e na
// acessibilidade; o WebGL só desenha). O shader deforma as imagens conforme a velocidade do
// scroll: estica na horizontal (mais nas bordas da tela), o miolo "fica para trás" como um pano,
// a lista ganha profundidade em curva e cada imagem é levemente abaulada (CRT).
import { Renderer, Camera, Transform, Plane, Program, Mesh, Texture } from 'ogl'
import { isLite } from './motion'

const vertex = /* glsl */ `
  attribute vec3 position;
  attribute vec2 uv;

  uniform mat4 modelMatrix;
  uniform mat4 viewMatrix;
  uniform mat4 projectionMatrix;
  uniform vec2 uViewport;
  uniform float uVelocity;   // velocidade normalizada do scroll (−1.5 … 1.5)
  uniform float uProgress;   // entrada: 0 → 1
  uniform float uStretch;    // quanto estica na horizontal por unidade de velocidade
  uniform float uDrag;       // quanto o miolo fica para trás (px por unidade de velocidade)
  uniform float uCurve;      // profundidade da curva da lista (px na borda da tela)
  uniform float uCrt;        // abaulado de cada imagem (px)
  uniform float uHorizontal; // 0 = lista vertical (home) · 1 = faixa horizontal (case)

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float h = uHorizontal;

    // distância do centro da tela no eixo do movimento: 0 no meio, ±1 nas bordas
    vec4 center = modelMatrix * vec4(pos.x * h, pos.y * (1.0 - h), 0.0, 1.0);
    float d = clamp(mix(center.y / (uViewport.y * 0.5), center.x / (uViewport.x * 0.5), h), -1.6, 1.6);

    // 1) estica no eixo transversal com a velocidade, mais longe do centro
    float k = 1.0 + uStretch * abs(uVelocity) * d * d;
    pos.x *= mix(k, 1.0, h);
    pos.y *= mix(1.0, k, h);

    vec4 world = modelMatrix * vec4(pos, 1.0);

    // 2) o miolo da imagem se desloca no sentido do movimento (curva de pano)
    world.y += (1.0 - h) * uVelocity * uDrag * sin(uv.x * 3.14159265);
    world.x -= h * uVelocity * uDrag * sin(uv.y * 3.14159265);

    // 3) lista em curva: longe do centro da tela, a imagem afunda
    world.z -= d * d * uCurve;

    // 4) abaulado leve de cada imagem (CRT)
    vec2 c = uv * 2.0 - 1.0;
    world.z -= dot(c, c) * uCrt;

    // entrada: sobe de baixo
    world.y -= (1.0 - uProgress) * uViewport.y * 0.18;

    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const fragment = /* glsl */ `
  precision highp float;

  uniform sampler2D tMap;
  uniform vec2 uImageSize;
  uniform vec2 uPlaneSize;
  uniform float uHover;
  uniform float uRadius;
  uniform float uVelocity;
  uniform float uProgress;
  uniform float uHorizontal;

  varying vec2 vUv;

  float roundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    // object-fit: cover
    float planeRatio = uPlaneSize.x / uPlaneSize.y;
    float imageRatio = uImageSize.x / uImageSize.y;
    vec2 scale = planeRatio > imageRatio
      ? vec2(1.0, imageRatio / planeRatio)
      : vec2(planeRatio / imageRatio, 1.0);
    vec2 uv = (vUv - 0.5) * scale + 0.5;

    // hover: zoom suave por dentro do recorte
    uv = (uv - 0.5) / (1.0 + 0.06 * uHover) + 0.5;

    // separação de cor leve, proporcional à velocidade
    float s = uVelocity * 0.006;
    vec2 dir = mix(vec2(0.0, s), vec2(s, 0.0), uHorizontal);
    vec3 col = vec3(
      texture2D(tMap, uv + dir).r,
      texture2D(tMap, uv).g,
      texture2D(tMap, uv - dir).b
    );

    // cantos arredondados (em px)
    vec2 p = (vUv - 0.5) * uPlaneSize;
    float dist = roundedBox(p, uPlaneSize * 0.5, uRadius);
    float alpha = 1.0 - smoothstep(-1.0, 0.5, dist);

    // entrada: revela de baixo para cima
    alpha *= smoothstep(1.0 - uProgress - 0.08, 1.0 - uProgress, vUv.y);

    gl_FragColor = vec4(col * alpha, alpha);
  }
`

// Desenha um card "logo" (fundo da marca + logo centralizado) num canvas 2D → textura.
async function logoCanvas({ background, logo, logoWidth = 0.615 }, w = 1540, h = Math.round(w * 0.65)) {
  const img = new Image()
  img.src = logo
  await img.decode()
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const ctx = cv.getContext('2d')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, w, h)
  const lw = w * logoWidth
  const lh = lw * (img.naturalHeight / img.naturalWidth || 0.2)
  ctx.drawImage(img, (w - lw) / 2, (h - lh) / 2, lw, lh)
  return cv
}

async function loadImage(src) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

// Imagem já no tamanho em que aparece na tela (largura em px reais). Baixa e redimensiona FORA da
// thread principal (createImageBitmap); a textura menor sobe para a GPU em ~1/3 do tempo de uma de
// 1920px. ImageBitmap ignora o flipY do WebGL, então a imagem já vem invertida. Sem suporte: <img>.
// `imgEl`: a <img> que a página já tem — reaproveitada para não baixar a imagem duas vezes.
async function loadImageSized(src, width, imgEl) {
  try {
    if (typeof createImageBitmap !== 'function') throw new Error('sem createImageBitmap')
    let full
    if (imgEl) {
      await imgEl.decode()
      full = await createImageBitmap(imgEl)
    } else {
      const blob = await (await fetch(src)).blob()
      full = await createImageBitmap(blob)
    }
    const w = Math.min(full.width, Math.max(320, Math.round(width)))
    const h = Math.round((w * full.height) / full.width)
    const bmp = await createImageBitmap(full, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high', imageOrientation: 'flipY' })
    full.close?.()
    return bmp
  } catch {
    return imgEl?.complete && imgEl.naturalWidth ? imgEl : loadImage(imgEl?.currentSrc || src)
  }
}

export function supportsWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export class ProjectsGL {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ el: HTMLElement, media: object }[]} items  el = <figure> que define posição e tamanho
   * @param {object} opts  { radius, stretch, drag, curve, crt, horizontal }
   *   horizontal: true para a faixa do case (a velocidade passa a ser a do movimento em x)
   */
  constructor(canvas, items, opts = {}) {
    // Em repouso só a curva e o CRT agem (sutis); estica e arrasto dependem da velocidade.
    this.opts = { radius: 20, stretch: 0.32, drag: 42, curve: 70, crt: 10, horizontal: false, ...opts }
    this.renderer = new Renderer({
      canvas,
      dpr: Math.min(window.devicePixelRatio || 1, isLite ? 1 : 1.75), // leve: menos pixels por quadro
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
    })
    this.gl = this.renderer.gl
    this.gl.clearColor(0, 0, 0, 0)
    this.camera = new Camera(this.gl, { fov: 45, near: 1, far: 10000 })
    this.scene = new Transform()
    this.geometry = new Plane(this.gl, { widthSegments: 32, heightSegments: 32 })
    this.velocity = 0
    // UM programa (shader) para todas as imagens: compilar um por imagem custava dezenas de ms
    // de uma vez. Cada imagem guarda os próprios valores (textura, tamanhos, entrada, hover) e os
    // copia para o programa logo antes de ser desenhada (onBeforeRender).
    this.program = new Program(this.gl, {
      vertex,
      fragment,
      transparent: true,
      depthTest: false,
      uniforms: {
        tMap: { value: null },
        uImageSize: { value: [16, 9] },
        uPlaneSize: { value: [1, 1] },
        uViewport: { value: [1, 1] },
        uVelocity: { value: 0 },
        uProgress: { value: 0 },
        uHover: { value: 0 },
        uRadius: { value: this.opts.radius },
        uStretch: { value: this.opts.stretch },
        uDrag: { value: this.opts.drag },
        uCurve: { value: this.opts.curve },
        uCrt: { value: this.opts.crt },
        uHorizontal: { value: this.opts.horizontal ? 1 : 0 },
      },
    })
    this.items = items.map((item) => this.createItem(item))
    this.ready = Promise.all(this.items.map((i) => i.loaded))
    this.resize()
  }

  createItem({ el, media }) {
    const texture = new Texture(this.gl, { generateMipmaps: false })
    // valores desta imagem (as animações de entrada/hover mexem aqui: item.uniforms.uProgress…)
    const uniforms = {
      tMap: { value: texture },
      uImageSize: { value: [16, 9] },
      uPlaneSize: { value: [1, 1] },
      uProgress: { value: 0 },
      uHover: { value: 0 },
    }
    const mesh = new Mesh(this.gl, { geometry: this.geometry, program: this.program })
    mesh.onBeforeRender(() => {
      const u = this.program.uniforms
      u.tMap.value = uniforms.tMap.value
      u.uImageSize.value = uniforms.uImageSize.value
      u.uPlaneSize.value = uniforms.uPlaneSize.value
      u.uProgress.value = uniforms.uProgress.value
      u.uHover.value = uniforms.uHover.value
    })
    mesh.setParent(this.scene)

    // Envio para a GPU assim que cada imagem fica pronta (já no tamanho exibido: ~2ms cada). Elas
    // chegam espalhadas — e não todas juntas no primeiro desenho, que travava a tela.
    // tamanho exibido em px reais (com o dpr do renderer), para não subir textura maior que a tela
    const shown = Math.ceil(el.getBoundingClientRect().width * this.renderer.dpr) || 1200
    const source = media.type === 'logo'
      ? logoCanvas(media, Math.min(1540, Math.max(480, shown)))
      : loadImageSized(media.src, shown, media.img)
    const loaded = source.then((src) => {
      texture.image = src
      texture.update()
      uniforms.uImageSize.value = [src.width || src.naturalWidth, src.height || src.naturalHeight]
    })
    return { el, mesh, uniforms, loaded }
  }

  resize() {
    this.width = window.innerWidth
    this.height = window.innerHeight
    this.renderer.setSize(this.width, this.height)
    this.camera.perspective({ aspect: this.width / this.height })
    // 1 unidade = 1px no plano z = 0
    const fov = (this.camera.fov * Math.PI) / 180
    this.camera.position.z = this.height / 2 / Math.tan(fov / 2)
    this.program.uniforms.uViewport.value = [this.width, this.height]
  }

  // velocity: px/quadro do movimento (scroll da lista, ou deslocamento da faixa no case)
  render(velocity = 0) {
    const target = Math.max(-1.5, Math.min(1.5, velocity / 40))
    this.velocity += (target - this.velocity) * 0.12
    for (const item of this.items) {
      const r = item.el.getBoundingClientRect()
      item.mesh.scale.set(r.width, r.height, 1)
      item.mesh.position.set(
        r.left + r.width / 2 - this.width / 2,
        -(r.top + r.height / 2 - this.height / 2),
        0,
      )
      item.uniforms.uPlaneSize.value = [r.width, r.height]
    }
    this.program.uniforms.uVelocity.value = this.velocity
    this.renderer.render({ scene: this.scene, camera: this.camera })
  }

  destroy() {
    this.items.forEach((i) => i.mesh.setParent(null))
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
