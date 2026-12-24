import { mix, texture, uniform, vec3 } from 'three/tsl'
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, ExtrudeGeometry, Group, MathUtils, Mesh, MeshBasicNodeMaterial, PlaneGeometry, Shape,
  SphereGeometry, SRGBColorSpace, Vector3,
} from 'three/webgpu'
import { construx, projects } from '../content/projects'
import { byNight } from './night'
import { paint } from './paint'

/** The round base in archipielago.glb. The screen is turned to the camera of the page. */
const BASE = { x: 5.87, y: 0.4, z: 3.36 }
const TURN = -0.2
/** Leans back a little, so it also reads from above on the map. */
const LEAN = -0.12
/** Of the whole screen with its legs. Small enough to leave the building as the tallest thing on the island. */
const SIZE = 0.5
const WIDTH = 3.2
const HEIGHT = 1.95
/** From the middle of the base, clear of the leaves of the palm beside it. */
const PLACE = { x: 0.24, z: -0.1 }
const FRAME = 0.09
const DEPTH = 0.14
/** Height of the lower edge above the base. */
const LIFT = 0.95

/** Pixels of the picture of each project, and of the strip with its name. */
const PICTURE = { width: 1280, height: 780, strip: 124 }

const slides = [
  { name: construx.name, kind: construx.kind, src: construx.image.src, fit: 'cover' },
  ...projects.map(({ name, kind, image }) => ({ name, kind, ...image })),
]
/** For the pointer, in world units: around the panel, and where the hint goes. */
const middle = new Vector3(PLACE.x, (LIFT + HEIGHT / 2) * SIZE, PLACE.z).applyAxisAngle(new Vector3(0, 1, 0), TURN)
export const SCREEN_BOX = {
  position: [BASE.x + middle.x, BASE.y + middle.y, BASE.z + middle.z] as [number, number, number],
  turn: TURN,
  size: [(WIDTH + FRAME * 2) * SIZE, (HEIGHT + FRAME * 2) * SIZE, 0.25] as [number, number, number],
}
export const SCREEN_TOP: [number, number, number] = [
  SCREEN_BOX.position[0], SCREEN_BOX.position[1] + (HEIGHT / 2 + FRAME + 0.45) * SIZE, SCREEN_BOX.position[2],
]

/** The picture of a project under its name, which a palm would cover at the bottom. Tall pictures and logos are shown whole. */
async function drawSlide(index: number) {
  const { name, kind, src, fit } = slides[index]
  const { width, height, strip } = PICTURE
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  const picture = new Image()
  picture.src = src
  await Promise.all([picture.decode(), document.fonts.load('700 60px "Baloo 2 Variable"', name)])

  const room = height - strip
  const background = context.createLinearGradient(0, strip, width, height)
  background.addColorStop(0, '#2b2a55')
  background.addColorStop(1, '#12142c')
  context.fillStyle = background
  context.fillRect(0, 0, width, height)
  // A very wide one keeps its whole width, over the colour of its own corner.
  const wide = picture.naturalWidth > picture.naturalHeight * 2
  if (wide) context.drawImage(picture, 0, 0, 1, 1, 0, 0, width, height)
  const whole = fit === 'contain' || picture.naturalHeight > picture.naturalWidth
  const scales = [width / picture.naturalWidth, room / picture.naturalHeight]
  const scale = wide ? scales[0] : whole ? Math.min(...scales) * 0.94 : Math.max(...scales)
  const [w, h] = [picture.naturalWidth * scale, picture.naturalHeight * scale]
  context.save()
  context.beginPath()
  context.rect(0, strip, width, room)
  context.clip()
  context.imageSmoothingQuality = 'high'
  // Pages are cut at the bottom, because their title is at the top.
  context.drawImage(picture, (width - w) / 2, strip + (whole || wide ? (room - h) / 2 : 0), w, h)
  context.restore()

  context.fillStyle = '#fff9ec'
  context.fillRect(0, 0, width, strip)
  context.textBaseline = 'middle'
  const middle = strip / 2 + 6
  context.fillStyle = '#17325c'
  context.font = '700 72px "Baloo 2 Variable"'
  context.fillText(name, 44, middle)
  context.fillStyle = '#4b5f80'
  context.font = '600 44px "Baloo 2 Variable"'
  context.textAlign = 'right'
  context.fillText(kind, width - 44, middle)

  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 16
  return map
}

function roundedPlate(width: number, height: number, radius: number, depth: number) {
  const [x, y] = [width / 2, height / 2]
  const shape = new Shape()
  shape.moveTo(-x + radius, -y)
  shape.lineTo(x - radius, -y).quadraticCurveTo(x, -y, x, -y + radius)
  shape.lineTo(x, y - radius).quadraticCurveTo(x, y, x - radius, y)
  shape.lineTo(-x + radius, y).quadraticCurveTo(-x, y, -x, y - radius)
  shape.lineTo(-x, -y + radius).quadraticCurveTo(-x, -y, -x + radius, -y)
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 })
}

/** The big screen of Proyectos. */
export function createProjectScreen() {
  const root = new Group()
  root.position.set(BASE.x, BASE.y, BASE.z)
  root.rotation.y = TURN

  /** Everything but the base, so it can fold into it. */
  const stand = new Group()
  stand.position.set(PLACE.x, 0, PLACE.z)
  root.add(stand)

  const dark = paint('#2c3050', '#171a30')
  const purple = paint('#7a4df0', '#4d2bb0')
  const metal = paint('#c9ced8', '#7f8798')

  // The shadow of the robot that stood here is painted on the base.
  const floor = new Mesh(new CylinderGeometry(0.5, 0.5, 0.02, 48), paint('#23263f', '#171a30'))
  floor.position.y = 0.005
  root.add(floor)

  const panel = new Group()
  panel.position.y = LIFT + HEIGHT / 2
  panel.rotation.x = LEAN
  const frame = new Mesh(roundedPlate(WIDTH + FRAME * 2, HEIGHT + FRAME * 2, 0.12, DEPTH), dark)
  frame.position.z = -DEPTH
  panel.add(frame)

  // Each needs a texture of its own, or the shader would read a single one for both.
  const blank = () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 2
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    return map
  }
  const from = texture(blank())
  const to = texture(blank())
  const change = uniform(1)
  const material = new MeshBasicNodeMaterial()
  const shown = mix(from.rgb, to.rgb, change)
  // A screen has its own light, so the night barely changes it.
  material.colorNode = mix(byNight(shown), shown.mul(vec3(0.95)), 0.9)
  const face = new Mesh(new PlaneGeometry(WIDTH, HEIGHT), material)
  face.position.z = 0.024
  panel.add(face)

  for (const side of [-1, 1]) {
    const ear = new Mesh(new BoxGeometry(0.1, HEIGHT * 0.42, DEPTH * 0.9), purple)
    ear.position.set(side * (WIDTH / 2 + FRAME + 0.05), 0, -DEPTH / 2)
    const leg = new Mesh(new CylinderGeometry(0.075, 0.095, LIFT + 0.5, 20), metal)
    leg.position.set(side * 0.42, (LIFT + 0.5) / 2, -DEPTH - 0.02)
    const foot = new Mesh(new CylinderGeometry(0.15, 0.17, 0.08, 24), purple)
    foot.position.set(side * 0.42, 0.04, -DEPTH - 0.02)
    panel.add(ear)
    stand.add(leg, foot)
  }
  const mast = new Mesh(new CylinderGeometry(0.022, 0.022, 0.22, 12), metal)
  mast.position.set(0, HEIGHT / 2 + FRAME + 0.1, -DEPTH / 2)
  const lamp = new Mesh(new SphereGeometry(0.075, 24, 16), paint('#ffd21f', '#d9a400', 1))
  lamp.position.set(0, HEIGHT / 2 + FRAME + 0.24, -DEPTH / 2)
  panel.add(mast, lamp)
  stand.add(panel)

  const loads = new Map<number, Promise<CanvasTexture>>()
  const load = (index: number) => {
    let slide = loads.get(index)
    if (!slide) loads.set(index, (slide = drawSlide(index)))
    return slide
  }
  let wanted = -1
  /** Changes the picture once it is ready. A missing one leaves the picture before it. */
  const show = async (index: number, still: boolean) => {
    if (index === wanted) return
    wanted = index
    try {
      const map = await load(index)
      if (wanted !== index) return
      from.value = to.value
      to.value = map
      change.value = still ? 1 : 0
    } catch (error) {
      console.warn(`Could not show ${slides[index].name} on the screen`, error)
    }
  }
  let size = 1
  const update = (delta: number, folded: boolean, still: boolean) => {
    const step = still ? 1 : delta / 0.6
    size = MathUtils.clamp(size + (folded ? -step : step), 0, 1)
    stand.visible = size > 0
    stand.scale.setScalar(SIZE * Math.max(MathUtils.smoothstep(size, 0, 1), 0.001))
    change.value = Math.min(1, change.value + delta / 0.45)
  }
  return { root, show, load, update }
}
