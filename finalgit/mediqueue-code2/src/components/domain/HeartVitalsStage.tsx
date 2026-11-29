import { useEffect, useRef, useState } from 'react'

/**
 * Hero visual: a genuine WebGL heart (marching-cubes isosurface + vessel tubes,
 * physically based material, image-based lighting) that beats in step with a
 * scrolling ECG drawn on the canvas behind it.
 *
 * The three.js bundle is imported lazily so the homepage paint is not blocked,
 * and everything is disposed on unmount. Reduced-motion users get a single
 * rendered frame; weak devices get a coarser mesh and a lower pixel ratio.
 */

const BPM = 72
const BEAT = 60 / BPM

type Status = 'loading' | 'ready' | 'fallback'

const gaussian = (u: number, center: number, width: number, amplitude: number) =>
  amplitude * Math.exp(-((u - center) ** 2) / (2 * width * width))

/** P-QRS-T complex, u in [0,1). R peak sits at 0.25 so it lines up with the beat. */
function ecgSample(u: number) {
  const x = u < 0 ? u + 1 : u
  return (
    gaussian(x, 0.12, 0.022, 0.13) +
    gaussian(x, 0.231, 0.008, -0.11) +
    gaussian(x, 0.25, 0.0075, 1) +
    gaussian(x, 0.269, 0.0095, -0.26) +
    gaussian(x, 0.4, 0.048, 0.24)
  )
}

/** Two-phase contraction: sharp systole at the R peak, softer second sound. */
function beatCurve(u: number) {
  const x = u < 0 ? u + 1 : u
  return gaussian(x, 0.25, 0.035, 1) + gaussian(x, 0.42, 0.075, 0.34)
}

interface Blob {
  c: [number, number, number]
  r: [number, number, number]
}

const HEART_BLOBS: Blob[] = [
  { c: [-0.16, -0.2, 0.02], r: [0.56, 0.74, 0.52] }, // left ventricle
  { c: [0.32, -0.1, 0.12], r: [0.42, 0.62, 0.44] }, // right ventricle
  { c: [-0.3, 0.5, -0.04], r: [0.31, 0.28, 0.3] }, // left atrium
  { c: [0.38, 0.44, 0.06], r: [0.33, 0.27, 0.31] }, // right atrium
  { c: [-0.02, -0.66, 0.0], r: [0.27, 0.32, 0.25] }, // apex
  { c: [0.03, 0.16, 0.0], r: [0.6, 0.5, 0.55] }, // atrioventricular body
]

const softMax = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.max(a, b) + h * h * k * 0.25
}

/** Implicit cardiac field; positive inside the muscle. Coordinates in [-1,1]. */
function heartValueAt(fx: number, fy: number, fz: number) {
  const front = 0.5 * (1 + Math.tanh(fz * 3.5))
  let v = -1
  for (const blob of HEART_BLOBS) {
    const dx = (fx - blob.c[0]) / blob.r[0]
    const dy = (fy - blob.c[1]) / blob.r[1]
    const dz = (fz - blob.c[2]) / blob.r[2]
    v = softMax(v, 1 - Math.sqrt(dx * dx + dy * dy + dz * dz), 0.24)
  }
  // interventricular groove down the front face
  const groove = Math.exp(-(((fx + 0.55 * (fy + 0.2) + 0.06) / 0.085) ** 2))
  v -= 0.075 * groove * front
  // coronary sulcus separating atria from ventricles
  const sulcus = Math.exp(-(((fy - 0.28 + 0.08 * fx) / 0.05) ** 2))
  v -= 0.045 * sulcus * front
  // interatrial cleft at the top of the base
  const cleft = Math.exp(-(((fx - 0.01) / 0.075) ** 2) - (((fy - 0.8) / 0.17) ** 2))
  v -= 0.14 * cleft * front
  // light fibrous modulation so highlights read as tissue, not plastic
  v += 0.009 * Math.sin(fx * 13) * Math.sin(fy * 16) * Math.sin(fz * 10)
  return v
}

/** Implicit field (0.5 = surface) sampled on a cube, fed to MarchingCubes. */
function buildHeartField(size: number) {
  const field = new Float32Array(size * size * size)
  const half = size / 2
  for (let z = 0; z < size; z++) {
    const fz = (z - half) / half
    for (let y = 0; y < size; y++) {
      const fy = (y - half) / half
      for (let x = 0; x < size; x++) {
        const fx = (x - half) / half
        field[z * size * size + y * size + x] = 0.5 + heartValueAt(fx, fy, fz) * 2.6
      }
    }
  }
  return field
}

export function HeartVitalsStage({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const ecgRef = useRef<HTMLCanvasElement>(null)
  const glRef = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<Status>('loading')

  useEffect(() => {
    const host = hostRef.current
    const ecgCanvas = ecgRef.current
    const glCanvas = glRef.current
    if (!host || !ecgCanvas || !glCanvas) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const coarse = window.matchMedia('(pointer: coarse)').matches
    const lowPower = coarse || (navigator.hardwareConcurrency ?? 8) <= 4
    const ecgCtx = ecgCanvas.getContext('2d')
    if (!ecgCtx) return

    let disposed = false
    let frame = 0
    let visible = true
    let renderer: import('three').WebGLRenderer | null = null
    let stage: {
      render: (time: number) => void
      resize: (width: number, height: number) => void
      dispose: () => void
    } | null = null
    let width = host.clientWidth
    let height = host.clientHeight

    const sizeEcg = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2)
      ecgCanvas.width = Math.max(1, Math.round(width * dpr))
      ecgCanvas.height = Math.max(1, Math.round(height * dpr))
      ecgCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const drawEcg = (time: number) => {
      if (!width || !height) return
      const ctx = ecgCtx
      ctx.clearRect(0, 0, width, height)

      // faint monitor grid
      const cell = Math.max(18, Math.round(width / 26))
      ctx.lineWidth = 1
      ctx.strokeStyle = 'rgba(126, 232, 222, 0.055)'
      ctx.beginPath()
      for (let x = 0; x <= width; x += cell) {
        ctx.moveTo(x, 0)
        ctx.lineTo(x, height)
      }
      for (let y = 0; y <= height; y += cell) {
        ctx.moveTo(0, y)
        ctx.lineTo(width, y)
      }
      ctx.stroke()

      const base = height * 0.56
      const amp = height * 0.31
      const beatWidth = Math.max(170, width * 0.42)
      const phase = time / BEAT

      const stroke = ctx.createLinearGradient(0, 0, width, 0)
      stroke.addColorStop(0, 'rgba(255, 96, 128, 0.3)')
      stroke.addColorStop(0.5, 'rgba(255, 112, 142, 0.82)')
      stroke.addColorStop(0.88, '#ffa6b8')
      stroke.addColorStop(1, '#ffe6eb')

      ctx.save()
      ctx.beginPath()
      for (let x = 0; x <= width; x += 1.5) {
        const u = (phase + x / beatWidth) % 1
        const y = base - ecgSample(u) * amp
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.lineJoin = 'round'
      ctx.lineWidth = 2.2
      ctx.strokeStyle = stroke
      ctx.shadowColor = 'rgba(255, 70, 108, 0.9)'
      ctx.shadowBlur = 18
      ctx.stroke()
      ctx.restore()

      // leading edge marker
      const edgeU = (phase + width / beatWidth) % 1
      const edgeY = base - ecgSample(edgeU) * amp
      ctx.save()
      ctx.beginPath()
      ctx.arc(width - 3, edgeY, 3.2, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255, 226, 233, 0.95)'
      ctx.shadowColor = 'rgba(255, 92, 124, 0.95)'
      ctx.shadowBlur = 18
      ctx.fill()
      ctx.restore()
    }

    const drawFrame = (time: number) => {
      drawEcg(time)
      stage?.render(time)
    }

    sizeEcg()
    drawEcg(0)

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      width = Math.max(1, entry.contentRect.width)
      height = Math.max(1, entry.contentRect.height)
      sizeEcg()
      stage?.resize(width, height)
      if (reduceMotion) drawFrame(0.42)
      else drawFrame(performance.now() / 1000)
    })
    ro.observe(host)

    const io = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting)
    })
    io.observe(host)

    const onVisibility = () => {
      visible = !document.hidden
    }
    document.addEventListener('visibilitychange', onVisibility)

    void (async () => {
      try {
        const THREE = await import('three')
        const { MarchingCubes } = await import('three/examples/jsm/objects/MarchingCubes.js')
        const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js')
        if (disposed) return

        renderer = new THREE.WebGLRenderer({
          canvas: glCanvas,
          antialias: !lowPower,
          alpha: true,
          powerPreference: 'high-performance',
        })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.4 : 2))
        renderer.setSize(width, height, false)
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.12

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50)
        camera.position.set(0, 0.05, 4.5)
        camera.lookAt(0, 0, 0)

        const pmrem = new THREE.PMREMGenerator(renderer)
        const envScene = new RoomEnvironment()
        const envTexture = pmrem.fromScene(envScene, 0.06).texture
        scene.environment = envTexture
        envScene.dispose?.()
        pmrem.dispose()

                const key = new THREE.DirectionalLight(0xfff1f3, 2.9)
        key.position.set(2.4, 3.2, 3.8)
        const rim = new THREE.DirectionalLight(0x64e0d6, 2)
        rim.position.set(-3.4, 0.6, -2.4)
        const fill = new THREE.DirectionalLight(0xff8aa0, 0.7)
        fill.position.set(-1.4, -2.2, 3.2)
        scene.add(key, rim, fill, new THREE.AmbientLight(0x2c1119, 0.55))

        const root = new THREE.Group()
        root.rotation.set(0.1, -0.52, 0.02)
        const fitScale = (w: number, h: number) => (w / h > 1.05 ? 0.9 : 0.78)
        root.scale.setScalar(fitScale(width, height))
        root.position.y = 0.04
        scene.add(root)

        const heart = new THREE.Group()
        root.add(heart)

        const heartMaterial = new THREE.MeshPhysicalMaterial({
          color: 0x8c0b1f,
          roughness: 0.62,
          metalness: 0.02,
          clearcoat: 0.14,
          clearcoatRoughness: 0.62,
          sheen: 0.35,
          sheenColor: new THREE.Color(0xe4879a),
          sheenRoughness: 0.75,
          emissive: new THREE.Color(0x240005),
          emissiveIntensity: 0.35,
          envMapIntensity: 0.38,
        })

        const resolution = lowPower ? 40 : 58
        const cubes = new MarchingCubes(resolution, heartMaterial, false, false, 260000)
        cubes.isolation = 0.5
        cubes.field.set(buildHeartField(resolution))
        cubes.update()
        cubes.frustumCulled = false
        cubes.scale.setScalar(1)
        heart.add(cubes)

        const vesselGeometry = (points: [number, number, number][], radius: number, segments = 48) =>
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z))),
            segments,
            radius,
            lowPower ? 8 : 14,
            false,
          )

        const vesselMaterial = new THREE.MeshPhysicalMaterial({
          color: 0xbf7e86,
          roughness: 0.56,
          clearcoat: 0.25,
          clearcoatRoughness: 0.55,
          envMapIntensity: 0.5,
        })
        const veinMaterial = new THREE.MeshPhysicalMaterial({
          color: 0x7d5464,
          roughness: 0.6,
          clearcoat: 0.2,
          clearcoatRoughness: 0.6,
          envMapIntensity: 0.5,
        })
        const veinBlueMaterial = new THREE.MeshPhysicalMaterial({
          color: 0x64788d,
          roughness: 0.6,
          clearcoat: 0.2,
          clearcoatRoughness: 0.6,
          envMapIntensity: 0.5,
        })

        const vessels: import('three').BufferGeometry[] = []
        const addVessel = (
          points: [number, number, number][],
          radius: number,
          material: import('three').Material,
          segments = 48,
        ) => {
          const geometry = vesselGeometry(points, radius, segments)
          vessels.push(geometry)
          heart.add(new THREE.Mesh(geometry, material))
          // round off the open end so cut vessels do not show a hollow disc
          const end = points[points.length - 1]
          const capGeometry = new THREE.SphereGeometry(radius, 12, 10)
          vessels.push(capGeometry)
          const cap = new THREE.Mesh(capGeometry, material)
          cap.position.set(end[0], end[1], end[2])
          heart.add(cap)
        }

        // ascending aorta and arch, rising clear of the silhouette
        addVessel(
          [
            [0.02, 0.34, 0.06],
            [0.06, 0.64, 0.02],
            [0.2, 0.92, -0.04],
            [0.4, 0.98, -0.18],
            [0.52, 0.82, -0.28],
          ],
          0.098,
          vesselMaterial,
          56,
        )
        addVessel([[0.21, 0.94, -0.06], [0.23, 1.16, -0.1]], 0.042, vesselMaterial, 20)
        addVessel([[0.33, 0.98, -0.13], [0.36, 1.18, -0.18]], 0.038, vesselMaterial, 20)
        addVessel([[0.45, 0.92, -0.22], [0.51, 1.1, -0.3]], 0.034, vesselMaterial, 20)
        // pulmonary trunk crossing in front of the arch
        addVessel(
          [
            [0.17, 0.3, 0.2],
            [0.1, 0.6, 0.16],
            [0.01, 0.88, 0.06],
          ],
          0.09,
          veinMaterial,
          40,
        )
        // superior vena cava draining into the right atrium
        addVessel(
          [
            [0.42, 0.32, -0.04],
            [0.46, 0.68, -0.1],
            [0.44, 1.02, -0.14],
          ],
          0.072,
          veinBlueMaterial,
          36,
        )

        // soft warm halo behind the heart
        const glowCanvas = document.createElement('canvas')
        glowCanvas.width = glowCanvas.height = 256
        const glowCtx = glowCanvas.getContext('2d')
        if (glowCtx) {
          const gradient = glowCtx.createRadialGradient(128, 128, 8, 128, 128, 126)
          gradient.addColorStop(0, 'rgba(255, 86, 118, 0.34)')
          gradient.addColorStop(0.45, 'rgba(220, 40, 78, 0.16)')
          gradient.addColorStop(1, 'rgba(160, 20, 60, 0)')
          glowCtx.fillStyle = gradient
          glowCtx.fillRect(0, 0, 256, 256)
        }
        const glowTexture = new THREE.CanvasTexture(glowCanvas)
        glowTexture.colorSpace = THREE.SRGBColorSpace
        const glowMaterial = new THREE.SpriteMaterial({
          map: glowTexture,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.45,
        })
        const glow = new THREE.Sprite(glowMaterial)
        glow.scale.set(4.6, 4.6, 1)
        glow.position.set(0, -0.02, -0.85)
        scene.add(glow)

        const render = (time: number) => {
          const phase = (((time / BEAT) % 1) + 1) % 1
          const pulse = beatCurve(phase)
          heart.scale.set(
            1 - 0.028 * pulse,
            1 + 0.02 * pulse,
            1 - 0.03 * pulse,
          )
          heart.position.y = -0.01 + 0.014 * pulse
          root.rotation.y = -0.52 + Math.sin(time * 0.32) * 0.18
          root.rotation.x = 0.1 + Math.sin(time * 0.23) * 0.045
          glowMaterial.opacity = 0.42 + 0.22 * pulse
          renderer?.render(scene, camera)
        }

        const resize = (nextWidth: number, nextHeight: number) => {
          if (!renderer) return
          camera.aspect = nextWidth / nextHeight
          camera.updateProjectionMatrix()
          renderer.setSize(nextWidth, nextHeight, false)
          root.scale.setScalar(fitScale(nextWidth, nextHeight))
        }

        const dispose = () => {
          cubes.geometry.dispose()
          heartMaterial.dispose()
          vesselMaterial.dispose()
          veinMaterial.dispose()
          veinBlueMaterial.dispose()
          for (const geometry of vessels) geometry.dispose()
          glowTexture.dispose()
          glowMaterial.dispose()
          envTexture.dispose()
          renderer?.dispose()
        }

        stage = { render, resize, dispose }
        setStatus('ready')

        if (reduceMotion) {
          render(0.42)
          return
        }

        const loop = () => {
          frame = requestAnimationFrame(loop)
          if (!visible) return
          const time = performance.now() / 1000
          drawFrame(time)
        }
        frame = requestAnimationFrame(loop)
      } catch (error) {
        console.warn('Heart visual unavailable, showing static fallback.', error)
        if (!disposed) setStatus('fallback')
      }
    })()

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      stage?.dispose()
      stage = null
      renderer = null
    }
  }, [])

  return (
    <div ref={hostRef} className={className} aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_70%_18%,rgba(255,74,110,0.16),rgba(4,17,29,0)_58%)]" />
      <canvas ref={ecgRef} className="absolute inset-0 h-full w-full" />
      <canvas
        ref={glRef}
        className="absolute inset-0 h-full w-full"
        style={{ opacity: status === 'ready' ? 1 : 0, transition: 'opacity 600ms ease' }}
      />
      {status === 'fallback' ? (
        <div className="absolute inset-0 grid place-items-center">
          <svg viewBox="0 0 100 92" className="h-2/3 w-2/3 text-brand/70" role="presentation">
            <path
              d="M50 86S8 58 8 32A22 22 0 0 1 50 19 22 22 0 0 1 92 32c0 26-42 54-42 54Z"
              fill="currentColor"
              opacity="0.5"
            />
            <path
              d="M6 48h20l6-12 8 26 7-18 5 4h42"
              fill="none"
              stroke="#ffb3c1"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ) : null}
    </div>
  )
}
