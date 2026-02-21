import * as THREE from 'three'
import { MonkeyScene } from './MonkeyScene'
import { MonkeyModel } from './MonkeyModel'
import { PhysicsWorld } from './PhysicsWorld'
import { MonkeyRagdoll } from './MonkeyRagdoll'
import { VerletTail } from './VerletTail'
import { ExpressionController } from './Expressions'
import { MonkeyStateMachine, STATES } from './StateMachine'
import { ProjectileSystem } from './Projectiles'
import { DragHandler } from './DragHandler'
import { RenderLoop } from './RenderLoop'
import { ClimbingController } from './FABRIK'
import type {
  MonkeyConfig,
  MonkeyExpression,
  Point2D,
  VineLeafData,
  VineBerryData,
  VineTendrilData,
} from './types'

export class MonkeyController {
  config: MonkeyConfig

  isHidden = false
  isSpeaking = false
  currentBubble: HTMLElement | null = null
  bubbleTimer: ReturnType<typeof setTimeout> | null = null
  bubbleFadeTimer: ReturnType<typeof setTimeout> | null = null
  autoTimer: ReturnType<typeof setTimeout> | null = null
  lookCount = 0
  currentObservation = ''
  currentLocation: Point2D = { x: 0.5, y: 0.5 }

  scene: MonkeyScene | null = null
  model: MonkeyModel | null = null
  physics: PhysicsWorld | null = null
  ragdoll: MonkeyRagdoll | null = null
  tail: VerletTail | null = null
  expressions: ExpressionController | null = null
  stateMachine: MonkeyStateMachine | null = null
  projectiles: ProjectileSystem | null = null
  dragHandler: DragHandler | null = null
  renderLoop: RenderLoop | null = null
  climbController: ClimbingController | null = null

  vineGroup: THREE.Group | null = null
  vineMesh: THREE.Mesh | null = null
  vineLeaves: VineLeafData[] = []
  vineBerries: VineBerryData[] = []
  vineTendrils: VineTendrilData[] = []
  vineAnchorX = 0

  private _vineMat!: THREE.MeshToonMaterial
  private _leafMatA!: THREE.MeshToonMaterial
  private _leafMatB!: THREE.MeshToonMaterial
  private _berryMat!: THREE.MeshToonMaterial
  private _leafGeoLg!: THREE.ShapeGeometry
  private _leafGeoSm!: THREE.ShapeGeometry

  private _clickCount = 0
  private _clickTimer: ReturnType<typeof setTimeout> | null = null
  private _boundOnResize: (() => void) | null = null
  private _boundOnClick: ((e: MouseEvent) => void) | null = null
  private _boundOnMouseMove: ((e: MouseEvent) => void) | null = null

  constructor(config: MonkeyConfig) {
    this.config = config
  }

  async init(): Promise<void> {
    const sw = this.config.screenWidth
    const sh = this.config.screenHeight

    this.scene = new MonkeyScene(this.config.containerEl)
    this.model = new MonkeyModel()
    this.scene.scene.add(this.model.root)

    this.physics = new PhysicsWorld(sw, sh)

    const startX = sw * 0.5
    const startY = 120
    this.ragdoll = new MonkeyRagdoll(this.physics, startX, startY)

    this.tail = new VerletTail(10, 7)
    this.tail.buildMeshes(this.scene.scene)

    this.expressions = new ExpressionController(this.model)

    this.projectiles = new ProjectileSystem(this.physics, this.scene.scene)

    this.stateMachine = new MonkeyStateMachine(
      this.ragdoll,
      this.model,
      this.expressions,
      this.tail,
      this.projectiles,
    )
    this.stateMachine.onStateChange = (newState, oldState) =>
      this._onStateChange(newState, oldState)

    this.climbController = new ClimbingController(this.ragdoll)

    this.dragHandler = new DragHandler(this.ragdoll, this.stateMachine)

    this.renderLoop = new RenderLoop({
      scene: this.scene,
      physics: this.physics,
      ragdoll: this.ragdoll,
      tail: this.tail,
      stateMachine: this.stateMachine,
      expressions: this.expressions,
      projectiles: this.projectiles,
      model: this.model,
      controller: this,
    })

    this._buildVine()

    this.stateMachine.transition('hang', { hangX: startX, hangY: 60 })

    this._boundOnResize = () => this._onResize()
    window.addEventListener('resize', this._boundOnResize)

    this._setupClickInteraction()
    this._setupEyeTracking()

    this.renderLoop.start()
  }

  // ---------------------------------------------------------------------------
  // Vine
  // ---------------------------------------------------------------------------

  _buildVine(): void {
    this.vineGroup = new THREE.Group()
    this.scene!.scene.add(this.vineGroup)

    const toonGrad = (vals: number[]): THREE.DataTexture => {
      const data = new Uint8Array(vals)
      const tex = new THREE.DataTexture(data, vals.length, 1, THREE.RedFormat)
      tex.minFilter = THREE.NearestFilter
      tex.magFilter = THREE.NearestFilter
      tex.needsUpdate = true
      return tex
    }

    this._vineMat = new THREE.MeshToonMaterial({
      color: 0x3d5a28,
      gradientMap: toonGrad([40, 120, 220]),
    })
    this._leafMatA = new THREE.MeshToonMaterial({
      color: 0x5daa3a,
      side: THREE.DoubleSide,
      gradientMap: toonGrad([60, 150, 240]),
    })
    this._leafMatB = new THREE.MeshToonMaterial({
      color: 0x3d8828,
      side: THREE.DoubleSide,
      gradientMap: toonGrad([50, 130, 230]),
    })
    this._berryMat = new THREE.MeshToonMaterial({
      color: 0xcc4444,
      gradientMap: toonGrad([80, 160, 240]),
    })

    const initCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 50, 0),
    ])
    this.vineMesh = new THREE.Mesh(
      new THREE.TubeGeometry(initCurve, 20, 2.5, 6, false),
      this._vineMat,
    )
    this.vineGroup.add(this.vineMesh)

    const makeLeaf = (w: number, h: number): THREE.ShapeGeometry => {
      const s = new THREE.Shape()
      s.moveTo(0, 0)
      s.bezierCurveTo(w, h * 0.2, w * 0.9, h * 0.6, 0, h)
      s.bezierCurveTo(-w * 0.9, h * 0.6, -w, h * 0.2, 0, 0)
      return new THREE.ShapeGeometry(s)
    }
    this._leafGeoLg = makeLeaf(5, 14)
    this._leafGeoSm = makeLeaf(3.5, 9)

    this.vineLeaves = []
    for (let i = 0; i < 8; i++) {
      const small = i % 3 === 2
      const mesh = new THREE.Mesh(
        small ? this._leafGeoSm : this._leafGeoLg,
        i % 2 === 0 ? this._leafMatA : this._leafMatB,
      )
      this.vineLeaves.push({
        mesh,
        t: 0.06 + (i / 8) * 0.55,
        rotOffset: (Math.random() - 0.5) * 0.6,
        side: i % 2 === 0 ? 1 : -1,
        scale: small ? 0.8 : 1.0 + Math.random() * 0.3,
        swayPhase: Math.random() * Math.PI * 2,
      })
      this.vineGroup.add(mesh)
    }

    this.vineBerries = []
    const berryGeo = new THREE.SphereGeometry(1.8, 6, 4)
    for (let i = 0; i < 4; i++) {
      const mesh = new THREE.Mesh(berryGeo, this._berryMat)
      this.vineBerries.push({
        mesh,
        t: 0.12 + i * 0.14,
        offsetX: (Math.random() - 0.5) * 8,
        offsetY: Math.random() * 4,
      })
      this.vineGroup.add(mesh)
    }

    this.vineTendrils = []
    for (let i = 0; i < 2; i++) {
      const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(initCurve, 10, 0.7, 4, false),
        this._vineMat,
      )
      this.vineTendrils.push({
        mesh,
        t: 0.25 + i * 0.3,
        side: i % 2 === 0 ? 1 : -1,
      })
      this.vineGroup.add(mesh)
    }

    this.vineAnchorX = this.ragdoll!.getTorsoPosition().x
  }

  _updateVine(): void {
    if (!this.vineGroup || this.isHidden) {
      if (this.vineGroup) this.vineGroup.visible = false
      return
    }
    this.vineGroup.visible = true

    const isAttached =
      this.stateMachine!.state === STATES.HANGING ||
      this.stateMachine!.state === STATES.SWINGING ||
      this.stateMachine!.state === STATES.THROWING

    if (isAttached) {
      this.vineAnchorX =
        (this.stateMachine!.data.hangX as number | undefined) ?? this.vineAnchorX
    }

    const handPos = this.ragdoll!.getHandPosition()
    const anchorX = this.vineAnchorX
    const anchorY = -10
    let curvePoints: THREE.Vector3[]

    if (isAttached) {
      const dx = handPos.x - anchorX
      const dy = handPos.y - anchorY
      const sag = Math.min(Math.abs(dx) * 0.12, 15)
      const sagDir = dx > 0 ? -1 : 1
      curvePoints = [
        new THREE.Vector3(anchorX, anchorY, -5),
        new THREE.Vector3(anchorX + dx * 0.08, anchorY + dy * 0.2, -5),
        new THREE.Vector3(anchorX + dx * 0.25 + sagDir * sag, anchorY + dy * 0.42, -5),
        new THREE.Vector3(anchorX + dx * 0.55, anchorY + dy * 0.65, -5),
        new THREE.Vector3(handPos.x, handPos.y, -5),
      ]
    } else {
      curvePoints = [
        new THREE.Vector3(anchorX, anchorY, -5),
        new THREE.Vector3(anchorX + 4, 30, -5),
        new THREE.Vector3(anchorX - 3, 65, -5),
        new THREE.Vector3(anchorX + 2, 100, -5),
        new THREE.Vector3(anchorX, 130, -5),
      ]
    }

    const curve = new THREE.CatmullRomCurve3(curvePoints)
    if (this.vineMesh!.geometry) this.vineMesh!.geometry.dispose()
    this.vineMesh!.geometry = new THREE.TubeGeometry(curve, 24, 2.5, 6, false)

    const time = performance.now() * 0.001
    for (const leaf of this.vineLeaves) {
      const t = Math.min(leaf.t, 0.98)
      try {
        const pt = curve.getPointAt(t)
        const tan = curve.getTangentAt(t)
        const perpX = -tan.y * leaf.side * 8
        const perpY = tan.x * leaf.side * 8
        leaf.mesh.position.set(pt.x + perpX, pt.y + perpY, -4)
        const baseAngle = Math.atan2(tan.y, tan.x)
        const outward = leaf.side > 0 ? -Math.PI / 3 : Math.PI + Math.PI / 3
        const sway = Math.sin(time * 1.5 + leaf.swayPhase) * 0.08
        leaf.mesh.rotation.z = baseAngle + outward + leaf.rotOffset + sway
        leaf.mesh.scale.set(leaf.scale, leaf.scale, 1)
        leaf.mesh.visible = true
      } catch {
        leaf.mesh.visible = false
      }
    }

    for (const berry of this.vineBerries) {
      try {
        const pt = curve.getPointAt(Math.min(berry.t, 0.98))
        berry.mesh.position.set(pt.x + berry.offsetX, pt.y + berry.offsetY, -3)
        berry.mesh.visible = true
      } catch {
        berry.mesh.visible = false
      }
    }

    for (const tendril of this.vineTendrils) {
      try {
        const pt = curve.getPointAt(Math.min(tendril.t, 0.95))
        const spiralPts: THREE.Vector3[] = []
        for (let i = 0; i < 10; i++) {
          const s = i / 9
          const angle = s * Math.PI * 3
          const r = (1 - s) * 12
          spiralPts.push(
            new THREE.Vector3(
              pt.x + Math.cos(angle) * r * tendril.side,
              pt.y + Math.sin(angle) * r * 0.5 + s * 20,
              -4,
            ),
          )
        }
        const spiralCurve = new THREE.CatmullRomCurve3(spiralPts)
        if (tendril.mesh.geometry) tendril.mesh.geometry.dispose()
        tendril.mesh.geometry = new THREE.TubeGeometry(spiralCurve, 10, 0.7, 4, false)
        tendril.mesh.visible = true
      } catch {
        tendril.mesh.visible = false
      }
    }
  }

  // ---------------------------------------------------------------------------
  // State change
  // ---------------------------------------------------------------------------

  private _onStateChange(newState: string, oldState: string): void {
    this.config.onStateChange?.(newState as any, oldState as any)
  }

  // ---------------------------------------------------------------------------
  // Click interaction
  // ---------------------------------------------------------------------------

  _setupClickInteraction(): void {
    this._boundOnClick = (e: MouseEvent) => {
      if (!this.ragdoll || this.isHidden) return
      if (!this.isOverMonkey(e.clientX, e.clientY)) return
      if (this.dragHandler?.isDragging) return

      this._clickCount++
      if (this._clickTimer) clearTimeout(this._clickTimer)
      this._clickTimer = setTimeout(() => {
        if (this._clickCount === 1) {
          this._onPoked()
        } else if (this._clickCount >= 2) {
          this._onShaken()
        }
        this._clickCount = 0
      }, 280)
    }
    document.addEventListener('click', this._boundOnClick)
  }

  private _onPoked(): void {
    this.expressions?.set('surprised', 800)
    this.tail?.applyImpulse(0, -2)
    this.look()
  }

  private _onShaken(): void {
    this.stateMachine?.transition('throwBanana')
  }

  // ---------------------------------------------------------------------------
  // Eye tracking
  // ---------------------------------------------------------------------------

  _setupEyeTracking(): void {
    this._boundOnMouseMove = (e: MouseEvent) => {
      if (!this.model || !this.ragdoll || this.isHidden) return

      const headPos = {
        x: this.ragdoll.bodies.head.position.x,
        y: this.ragdoll.bodies.head.position.y,
      }
      const dx = e.clientX - headPos.x
      const dy = e.clientY - headPos.y
      const dist = Math.sqrt(dx * dx + dy * dy)

      if (dist < 10) return

      const maxOffset = 3.5
      const normalizedDx = (dx / dist) * Math.min(dist / 200, 1) * maxOffset
      const normalizedDy = (dy / dist) * Math.min(dist / 200, 1) * maxOffset

      const eyeL = this.model.parts.eyeL
      const eyeR = this.model.parts.eyeR
      if (eyeL?.iris) {
        eyeL.iris.position.x = normalizedDx
        eyeL.iris.position.y = 1 + normalizedDy
        eyeL.pupil.position.x = normalizedDx
        eyeL.pupil.position.y = 1 + normalizedDy
      }
      if (eyeR?.iris) {
        eyeR.iris.position.x = normalizedDx
        eyeR.iris.position.y = 1 + normalizedDy
        eyeR.pupil.position.x = normalizedDx
        eyeR.pupil.position.y = 1 + normalizedDy
      }
    }
    document.addEventListener('mousemove', this._boundOnMouseMove)
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  getScreenPosition(): Point2D {
    if (!this.ragdoll) return { x: 0, y: 0 }
    return this.ragdoll.getTorsoPosition()
  }

  isOverMonkey(x: number, y: number): boolean {
    if (!this.ragdoll) return false
    const pos = this.ragdoll.getTorsoPosition()
    const dx = x - pos.x
    const dy = y - pos.y
    return Math.sqrt(dx * dx + dy * dy) < 55
  }

  dismiss(): void {
    this.isHidden = true
    if (this.model) this.model.root.visible = false
    if (this.autoTimer) {
      clearTimeout(this.autoTimer)
      this.autoTimer = null
    }
    this.removeBubble()
  }

  summon(): void {
    this.isHidden = false
    if (this.model) this.model.root.visible = true
  }

  setExpression(name: MonkeyExpression, duration = 0): void {
    this.expressions?.set(name, duration)
    this.config.onExpressionChange?.(name)
  }

  setPositionHint(hint: string): void {
    if (!this.ragdoll || !this.stateMachine) return
    const sw = this.config.screenWidth
    let hangX: number

    switch (hint) {
      case 'left':
        hangX = sw * 0.15
        break
      case 'right':
        hangX = sw * 0.85
        break
      case 'center':
        hangX = sw * 0.5
        break
      case 'top-left':
        hangX = sw * 0.1
        break
      case 'top-right':
        hangX = sw * 0.9
        break
      default:
        hangX = sw * 0.5
    }
    hangX = Math.max(80, Math.min(hangX, sw - 80))
    this.stateMachine.transition('hang', { hangX, hangY: 60 })
  }

  // ---------------------------------------------------------------------------
  // Observation — calls config callback instead of Claude directly
  // ---------------------------------------------------------------------------

  look(): void {
    this.lookCount++
    this.expressions?.set('thinking', 3000)
    this.config.onObservationRequest?.()
  }

  // ---------------------------------------------------------------------------
  // Thought bubble
  // ---------------------------------------------------------------------------

  showBubble(text: string): void {
    this.removeBubble()

    const pos = this.getScreenPosition()
    const screenMid = window.innerWidth / 2

    const bubble = document.createElement('div')
    bubble.className = 'thought-bubble'

    const trail = document.createElement('div')
    trail.className = 'thought-trail'
    for (let i = 0; i < 3; i++) {
      const dot = document.createElement('div')
      dot.className = 'thought-dot'
      trail.appendChild(dot)
    }
    bubble.appendChild(trail)

    const cloud = document.createElement('div')
    cloud.className = 'thought-cloud'

    const closeBtn = document.createElement('div')
    closeBtn.className = 'bubble-close'
    closeBtn.innerHTML = '&times;'
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation()
      this.removeBubble()
    })
    cloud.appendChild(closeBtn)

    const textDiv = document.createElement('div')
    textDiv.className = 'bubble-text'
    textDiv.textContent = text
    cloud.appendChild(textDiv)

    const actions = document.createElement('div')
    actions.className = 'bubble-actions'
    actions.innerHTML = `
      <button class="bubble-action-btn act-think">think</button>
      <button class="bubble-action-btn act-build">build</button>
      <button class="bubble-action-btn act-find">find</button>`
    cloud.appendChild(actions)
    bubble.appendChild(cloud)

    let bLeft = pos.x < screenMid ? pos.x + 60 : pos.x - 380
    bLeft = Math.max(10, Math.min(bLeft, window.innerWidth - 380))
    bubble.style.left = bLeft + 'px'
    bubble.style.top = Math.max(30, pos.y - 30) + 'px'

    this.config.containerEl.appendChild(bubble)
    requestAnimationFrame(() => bubble.classList.add('visible'))

    cloud.querySelector('.act-think')!.addEventListener('click', (e) => {
      e.stopPropagation()
      this.config.onBubbleAction?.('think', this.currentObservation)
    })
    cloud.querySelector('.act-build')!.addEventListener('click', (e) => {
      e.stopPropagation()
      this.config.onBubbleAction?.('build', this.currentObservation)
    })
    cloud.querySelector('.act-find')!.addEventListener('click', (e) => {
      e.stopPropagation()
      this.config.onBubbleAction?.('find', this.currentObservation)
    })

    this.currentBubble = bubble
    this.bubbleFadeTimer = setTimeout(() => {
      if (this.currentBubble) this.currentBubble.classList.add('fading')
    }, 15000)
    this.bubbleTimer = setTimeout(() => {
      this.removeBubble()
    }, 20000)
  }

  removeBubble(): void {
    if (this.currentBubble) {
      this.currentBubble.remove()
      this.currentBubble = null
    }
    if (this.bubbleTimer) {
      clearTimeout(this.bubbleTimer)
      this.bubbleTimer = null
    }
    if (this.bubbleFadeTimer) {
      clearTimeout(this.bubbleFadeTimer)
      this.bubbleFadeTimer = null
    }
  }

  // ---------------------------------------------------------------------------
  // Resize
  // ---------------------------------------------------------------------------

  private _onResize(): void {
    const w = window.innerWidth
    const h = window.innerHeight
    this.scene?.resize()
    this.physics?.updateBoundaries(w, h)
  }

  // ---------------------------------------------------------------------------
  // Cleanup
  // ---------------------------------------------------------------------------

  destroy(): void {
    if (this.renderLoop) {
      this.renderLoop.stop()
      this.renderLoop = null
    }
    if (this.dragHandler) {
      this.dragHandler.destroy()
      this.dragHandler = null
    }
    if (this._boundOnResize) {
      window.removeEventListener('resize', this._boundOnResize)
      this._boundOnResize = null
    }
    if (this._boundOnClick) {
      document.removeEventListener('click', this._boundOnClick)
      this._boundOnClick = null
    }
    if (this._boundOnMouseMove) {
      document.removeEventListener('mousemove', this._boundOnMouseMove)
      this._boundOnMouseMove = null
    }
    if (this._clickTimer) {
      clearTimeout(this._clickTimer)
      this._clickTimer = null
    }
    this.removeBubble()
    if (this.autoTimer) {
      clearTimeout(this.autoTimer)
      this.autoTimer = null
    }
    if (this.projectiles) {
      this.projectiles.clear()
      this.projectiles = null
    }
    if (this.scene) {
      this.scene.renderer.dispose()
      this.scene.renderer.domElement.remove()
      this.scene = null
    }
    this.model = null
    this.physics = null
    this.ragdoll = null
    this.tail = null
    this.expressions = null
    this.stateMachine = null
    this.climbController = null
    this.vineGroup = null
    this.vineMesh = null
    this.vineLeaves = []
    this.vineBerries = []
    this.vineTendrils = []
  }
}
