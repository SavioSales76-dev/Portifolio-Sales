// Pilha de shapes do footer (CONTEXTO.md §5.7): os shapes caem do topo com gravidade, se empilham
// sobre as letras do wordmark e são empurrados pelo cursor (sem clique) num raio de ~160px.
// A física é do Matter.js; o desenho é DOM: cada shape é um elemento posicionado por transform.
//
//   const pile = createShapePile({ stage, items, colliders, floorY })
//   pile.drop()      ← solta os shapes (uma vez)
//   pile.pause() / pile.resume()  ← para o loop quando o footer sai da tela
//   pile.destroy()
import Matter from 'matter-js'
import { gsap } from './gsap'

const { Engine, Bodies, Body, Composite, Sleeping } = Matter

const RADIUS = 160 // alcance do cursor (px)

/**
 * @param {object} o
 * @param {HTMLElement} o.stage    camada que contém os shapes (referência das coordenadas)
 * @param {{el: HTMLElement, size: number, x: number, delay: number}[]} o.items
 * @param {{x: number, y: number, w: number, h: number}[]} o.colliders  letras (retângulos estáticos)
 * @param {number} o.floorY        chão (topo dos créditos)
 */
export function createShapePile({ stage, items, colliders, floorY }) {
  const W = stage.clientWidth
  const engine = Engine.create({ enableSleeping: true })
  engine.gravity.y = 1.1

  const wall = 200
  const statics = [
    Bodies.rectangle(W / 2, floorY + wall / 2, W * 2, wall, { isStatic: true }), // chão
    Bodies.rectangle(-wall / 2, 0, wall, floorY * 4, { isStatic: true }), // paredes
    Bodies.rectangle(W + wall / 2, 0, wall, floorY * 4, { isStatic: true }),
    ...colliders.map((c) => Bodies.rectangle(c.x + c.w / 2, c.y + c.h / 2, c.w, c.h, { isStatic: true, chamfer: { radius: Math.min(c.w, c.h) * 0.12 } })),
  ]
  Composite.add(engine.world, statics)

  // Cada shape: retângulo com cantos chanfrados (aproxima bem os shapes de 256×256)
  const bodies = items.map((it) => {
    const b = Bodies.rectangle(it.x, -it.size * 1.5, it.size * 0.92, it.size * 0.92, {
      chamfer: { radius: it.size * 0.22 },
      restitution: 0.25,
      friction: 0.35,
      frictionAir: 0.012,
      density: 0.0018,
      angle: gsap.utils.random(-0.6, 0.6),
    })
    it.body = b
    render(it)
    return b
  })

  function render(it) {
    const { x, y } = it.body.position
    it.el.style.transform = `translate(${x - it.size / 2}px, ${y - it.size / 2}px) rotate(${it.body.angle}rad)`
  }

  let running = false
  let dropped = false
  const calls = []
  const tick = (_t, dt) => {
    Engine.update(engine, Math.min(dt || 16.7, 32))
    items.forEach((it) => { if (it.added) render(it) })
  }

  function drop() {
    if (dropped) return
    dropped = true
    resume()
    items.forEach((it, i) => {
      calls.push(gsap.delayedCall(it.delay, () => {
        it.added = true
        Composite.add(engine.world, bodies[i])
        it.el.style.visibility = 'inherit' // herda o hidden do footer quando ele sai da tela
      }))
    })
  }
  function resume() {
    if (running || !dropped) return
    running = true
    gsap.ticker.add(tick)
  }
  function pause() {
    if (!running) return
    running = false
    gsap.ticker.remove(tick)
  }

  // Cursor: empurra os shapes próximos para longe, com força pela distância e pela velocidade
  let last = null
  function onMove(e) {
    const r = stage.getBoundingClientRect()
    const p = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }
    if (last) {
      const dt = Math.max(p.t - last.t, 8)
      const speed = Math.min(Math.hypot(p.x - last.x, p.y - last.y) / dt, 4) // px/ms
      if (speed > 0.02) push(p, speed)
    }
    last = p
  }
  function onLeave() { last = null }

  function push(p, speed) {
    items.forEach((it) => {
      if (!it.added) return
      const b = it.body
      const dx = b.position.x - p.x
      const dy = b.position.y - p.y
      const d = Math.hypot(dx, dy)
      if (d > RADIUS + it.size / 2 || d < 1) return
      const k = 1 - Math.min(d / (RADIUS + it.size / 2), 1)
      const f = k * (0.6 + speed * 1.4) * b.mass * 0.012
      Sleeping.set(b, false)
      Body.applyForce(b, b.position, { x: (dx / d) * f, y: (dy / d) * f - f * 0.35 })
      Body.setAngularVelocity(b, b.angularVelocity + (dx > 0 ? 1 : -1) * k * 0.08 * (0.5 + speed))
    })
  }

  stage.addEventListener('pointermove', onMove)
  stage.addEventListener('pointerleave', onLeave)

  function destroy() {
    pause()
    stage.removeEventListener('pointermove', onMove)
    stage.removeEventListener('pointerleave', onLeave)
    calls.forEach((c) => c.kill())
    Composite.clear(engine.world, false)
    Engine.clear(engine)
  }

  return { drop, pause, resume, destroy }
}
