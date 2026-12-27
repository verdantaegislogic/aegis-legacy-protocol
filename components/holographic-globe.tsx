"use client"

import { Html, OrbitControls, PerspectiveCamera, Sparkles } from "@react-three/drei"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import * as THREE from "three"
import type { SignalLocation } from "@/components/street-view-modal"

type TelemetryStatus = "Verified Signals" | "Needs Verification" | "Active Ingestion"
type TelemetryNode = SignalLocation & { telemetryStatus: TelemetryStatus }

const activeLocations: TelemetryNode[] = [
  { id: "WEST-02", name: "Sierra relay", region: "California, USA", latitude: 38.58, longitude: -121.49, status: "Verified", telemetryStatus: "Verified Signals", latency: "142ms", confidence: "0.98", lastSeen: "09:42:18 UTC" },
  { id: "EUROPE-07", name: "North Sea relay", region: "Amsterdam, Netherlands", latitude: 52.37, longitude: 4.9, status: "Verified", telemetryStatus: "Verified Signals", latency: "167ms", confidence: "0.96", lastSeen: "09:41:02 UTC" },
  { id: "APAC-04", name: "Pacific relay", region: "Tokyo, Japan", latitude: 35.68, longitude: 139.69, status: "Verified", telemetryStatus: "Verified Signals", latency: "184ms", confidence: "0.97", lastSeen: "09:39:44 UTC" },
  { id: "NORTH-11", name: "Arctic relay", region: "Reykjavik, Iceland", latitude: 64.15, longitude: -21.94, status: "Needs verification", telemetryStatus: "Needs Verification", latency: "231ms", confidence: "0.71", lastSeen: "09:37:20 UTC" },
  { id: "EAST-05", name: "Harbor relay", region: "Busan, South Korea", latitude: 35.18, longitude: 129.08, status: "Ingesting", telemetryStatus: "Active Ingestion", latency: "119ms", confidence: "0.89", lastSeen: "09:36:08 UTC" },
  { id: "SOUTH-03", name: "Cape relay", region: "Cape Town, South Africa", latitude: -33.92, longitude: 18.42, status: "Ingesting", telemetryStatus: "Active Ingestion", latency: "198ms", confidence: "0.91", lastSeen: "09:34:52 UTC" },
]

const statusColors: Record<TelemetryStatus, string> = {
  "Verified Signals": "#39ff88",
  "Needs Verification": "#ff4567",
  "Active Ingestion": "#ffe04a",
}

export function latLngToVector(latitude: number, longitude: number, radius = 2.03) {
  const phi = (90 - latitude) * (Math.PI / 180)
  const theta = (longitude + 180) * (Math.PI / 180)
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  )
}

function createFallbackEarthTexture() {
  if (typeof document === "undefined") return new THREE.Texture()

  const canvas = document.createElement("canvas")
  canvas.width = 1024
  canvas.height = 512
  const context = canvas.getContext("2d")
  if (!context) return new THREE.Texture()

  const ocean = context.createLinearGradient(0, 0, 0, canvas.height)
  ocean.addColorStop(0, "#092b46")
  ocean.addColorStop(0.5, "#061b32")
  ocean.addColorStop(1, "#09263d")
  context.fillStyle = ocean
  context.fillRect(0, 0, canvas.width, canvas.height)

  const project = ([longitude, latitude]: [number, number]) => [
    ((longitude + 180) / 360) * canvas.width,
    ((90 - latitude) / 180) * canvas.height,
  ]
  const continents: [number, number][][] = [
    [[-168, 68], [-145, 72], [-126, 58], [-123, 48], [-112, 32], [-98, 18], [-83, 9], [-78, 25], [-80, 45], [-94, 54], [-106, 63], [-130, 70]],
    [[-81, 12], [-68, 8], [-51, -3], [-44, -20], [-55, -36], [-67, -56], [-74, -42], [-78, -18]],
    [[-11, 72], [15, 70], [32, 58], [45, 48], [35, 35], [28, 10], [17, -35], [7, -35], [-2, -5], [-16, 15], [-18, 38], [-8, 55]],
    [[-10, 58], [-6, 70], [10, 72], [28, 65], [42, 55], [32, 45], [15, 46], [3, 51]],
    [[30, 70], [60, 75], [95, 72], [130, 58], [160, 60], [178, 50], [150, 42], [135, 35], [122, 20], [105, 8], [98, 20], [82, 8], [70, 22], [57, 25], [45, 40], [33, 48]],
    [[112, -11], [130, -10], [153, -25], [146, -40], [126, -44], [114, -31]],
    [[-52, 82], [-30, 76], [-22, 64], [-42, 58], [-55, 68]],
    [[-180, -68], [-150, -73], [-100, -70], [-50, -75], [0, -70], [50, -74], [100, -69], [150, -73], [180, -68], [180, -90], [-180, -90]],
  ]
  context.fillStyle = "#456b55"
  context.strokeStyle = "#73906c"
  context.lineWidth = 2
  for (const continent of continents) {
    context.beginPath()
    continent.forEach((coordinate, index) => {
      const [x, y] = project(coordinate)
      if (index === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    })
    context.closePath()
    context.fill()
    context.stroke()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.anisotropy = 4
  return texture
}

function EarthSurface() {
  const [texture, setTexture] = useState(createFallbackEarthTexture)
  const textureRef = useRef(texture)

  useEffect(() => {
    let disposed = false
    textureRef.current.needsUpdate = true
    const image = new Image()
    image.onload = () => {
      if (disposed) return

      const canvas = document.createElement("canvas")
      canvas.width = 1024
      canvas.height = 512
      const context = canvas.getContext("2d")
      if (!context) {
        console.warn("Unable to prepare the Earth texture; keeping the procedural globe.")
        return
      }

      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const loadedTexture = new THREE.CanvasTexture(canvas)
      loadedTexture.colorSpace = THREE.SRGBColorSpace
      loadedTexture.wrapS = THREE.RepeatWrapping
      loadedTexture.anisotropy = 4
      textureRef.current.dispose()
      textureRef.current = loadedTexture
      setTexture(loadedTexture)
    }
    image.onerror = () => {
      console.warn("Earth texture failed to load; keeping the procedural globe.")
    }
    image.src = "/assets/3d/texture_earth.webp"

    return () => {
      disposed = true
      image.onload = null
      image.onerror = null
      textureRef.current.dispose()
    }
  }, [])

  return (
    <mesh>
      <sphereGeometry args={[2, 64, 64]} />
      <meshStandardMaterial map={texture} color="#d9edff" roughness={0.92} metalness={0} />
    </mesh>
  )
}

function Graticule() {
  const geometry = useMemo(() => {
    const positions: number[] = []
    const radius = 2.018
    const addLine = (start: THREE.Vector3, end: THREE.Vector3) => {
      positions.push(start.x, start.y, start.z, end.x, end.y, end.z)
    }

    for (let latitude = -75; latitude <= 75; latitude += 15) {
      let previous = latLngToVector(latitude, -180, radius)
      for (let longitude = -176; longitude <= 180; longitude += 4) {
        const next = latLngToVector(latitude, longitude, radius)
        addLine(previous, next)
        previous = next
      }
    }
    for (let longitude = -180; longitude < 180; longitude += 15) {
      let previous = latLngToVector(-88, longitude, radius)
      for (let latitude = -84; latitude <= 88; latitude += 4) {
        const next = latLngToVector(latitude, longitude, radius)
        addLine(previous, next)
        previous = next
      }
    }

    const result = new THREE.BufferGeometry()
    result.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
    return result
  }, [])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color="#3dbdca" transparent opacity={0.24} />
    </lineSegments>
  )
}

function CameraFocus({
  targetLocation,
  onComplete,
}: {
  targetLocation: SignalLocation | null
  onComplete: (location: SignalLocation) => void
}) {
  const { camera } = useThree()
  const animation = useRef<{ from: THREE.Vector3; to: THREE.Vector3; started: number; target: SignalLocation } | null>(null)
  const lastTargetId = useRef<string | null>(null)

  useFrame(() => {
    if (targetLocation && targetLocation.id !== lastTargetId.current) {
      const target = latLngToVector(targetLocation.latitude, targetLocation.longitude, 3.35)
        .normalize()
        .multiplyScalar(3.35)
      animation.current = {
        from: camera.position.clone(),
        to: target,
        started: performance.now(),
        target: targetLocation,
      }
      lastTargetId.current = targetLocation.id
    }

    if (!targetLocation) {
      lastTargetId.current = null
    }

    if (!animation.current) return
    const progress = Math.min((performance.now() - animation.current.started) / 720, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    camera.position.lerpVectors(animation.current.from, animation.current.to, eased)
    camera.lookAt(0, 0, 0)
    if (progress === 1) {
      const completed = animation.current.target
      animation.current = null
      lastTargetId.current = null
      onComplete(completed)
    }
  })

  return null
}

function GlobeScene({
  onSelect,
  showGrid,
  showGraticule,
  showMarkers,
}: {
  onSelect: (location: SignalLocation) => void
  showGrid: boolean
  showGraticule: boolean
  showMarkers: boolean
}) {
  const group = useRef<THREE.Group>(null)

  return (
    <group ref={group} rotation={[0, -0.45, 0]}>
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 3, 5]} intensity={2} color="#d9edff" />
      <mesh>
        <sphereGeometry args={[2.075, 48, 48]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          side={THREE.BackSide}
          vertexShader="varying vec3 vNormal; varying vec3 vViewPosition; void main() { vec4 viewPosition = modelViewMatrix * vec4(position, 1.0); vNormal = normalize(normalMatrix * normal); vViewPosition = -viewPosition.xyz; gl_Position = projectionMatrix * viewPosition; }"
          fragmentShader="varying vec3 vNormal; varying vec3 vViewPosition; void main() { float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0), 2.2); gl_FragColor = vec4(0.0, 0.72, 0.92, rim * 0.28); }"
        />
      </mesh>
      <Suspense fallback={null}>
        <EarthSurface />
      </Suspense>
      {showGrid && (
        <mesh>
          <sphereGeometry args={[2.012, 32, 32]} />
          <meshBasicMaterial color="#00d9e8" wireframe transparent opacity={0.16} />
        </mesh>
      )}
      {showGraticule && <Graticule />}
      {showMarkers && activeLocations.map((location) => {
          const position = latLngToVector(location.latitude, location.longitude, 2.03)
          return (
            <group key={location.id} position={position}>
              <mesh
                onClick={(event) => {
                  event.stopPropagation()
                  onSelect(location)
                }}
                onPointerOver={() => {
                  document.body.style.cursor = "pointer"
                }}
                onPointerOut={() => {
                  document.body.style.cursor = "auto"
                }}
              >
                <sphereGeometry args={[0.085, 12, 12]} />
                <meshBasicMaterial color={statusColors[location.telemetryStatus]} />
              </mesh>
              <mesh scale={1.8}>
                <sphereGeometry args={[0.085, 10, 10]} />
                <meshBasicMaterial color={statusColors[location.telemetryStatus]} transparent opacity={0.22} />
              </mesh>
              <Html center distanceFactor={8} style={{ pointerEvents: "none" }}>
                <span
                  className="globe-node-pulse"
                  style={{ ["--node-color" as string]: statusColors[location.telemetryStatus] }}
                />
              </Html>
            </group>
          )
        })}
      <Sparkles count={80} scale={7} size={1.5} speed={0.25} color="#00f0ff" />
    </group>
  )
}

class GlobeErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

export function HolographicGlobe({
  onSelect,
  activeNodeId,
}: {
  onSelect: (location: SignalLocation) => void
  activeNodeId?: string | null
}) {
  const [focusedLocation, setFocusedLocation] = useState<SignalLocation | null>(null)
  const [webglLost, setWebglLost] = useState(false)
  const [showGrid, setShowGrid] = useState(true)
  const [showGraticule, setShowGraticule] = useState(true)
  const [showMarkers, setShowMarkers] = useState(true)

  const handleFocusComplete = (location: SignalLocation) => {
    setFocusedLocation(null)
    onSelect(location)
  }

  const labelNodeId = focusedLocation?.id ?? activeNodeId ?? "WEST-02"

  const fallbackView = (
    <div className="flex h-full min-h-72 flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
        3D telemetry fallback
      </p>
      <p className="max-w-sm text-xs leading-5 text-muted-foreground">
        WebGL is unavailable on this device. Select any relay node below to inspect its telemetry snapshot.
      </p>
    </div>
  )

  return (
    <div className="flex flex-col">
      <div
        className="holographic-globe"
        aria-label="Interactive Three.js globe showing global signal nodes"
        role="application"
      >
        <GlobeErrorBoundary fallback={fallbackView}>
          {webglLost ? (
            fallbackView
          ) : (
            <Canvas
              dpr={[1, 2]}
              gl={{ antialias: true, alpha: true }}
              onCreated={({ gl }) => {
                gl.domElement.addEventListener("webglcontextlost", (event) => {
                  event.preventDefault()
                  setWebglLost(true)
                })
              }}
            >
              <PerspectiveCamera makeDefault position={[0, 0, 6.4]} fov={38} />
              <color attach="background" args={["#030712"]} />
              <CameraFocus targetLocation={focusedLocation} onComplete={handleFocusComplete} />
              <GlobeScene
                onSelect={setFocusedLocation}
                showGrid={showGrid}
                showGraticule={showGraticule}
                showMarkers={showMarkers}
              />
              <OrbitControls
                enablePan={false}
                enableDamping
                dampingFactor={0.08}
                minDistance={2.25}
                maxDistance={9}
                rotateSpeed={0.55}
                zoomSpeed={1.15}
                touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
              />
            </Canvas>
          )}
        </GlobeErrorBoundary>
        <div className="absolute left-3 top-3 z-10 flex flex-wrap gap-1.5" role="group" aria-label="Globe overlay layers">
          {([
            ["Grid", showGrid, setShowGrid],
            ["Graticule", showGraticule, setShowGraticule],
            ["Markers", showMarkers, setShowMarkers],
          ] as const).map(([label, enabled, setEnabled]) => (
            <button
              key={label}
              type="button"
              aria-pressed={enabled}
              onClick={() => setEnabled(!enabled)}
              className={`rounded border px-2 py-1 font-mono text-[9px] uppercase tracking-wider backdrop-blur-sm ${
                enabled
                  ? "border-primary/60 bg-background/80 text-primary"
                  : "border-border bg-background/60 text-muted-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="globe-scanline" aria-hidden="true" />
        <div className="globe-label globe-label-west">NODE / {labelNodeId}</div>
        <div className="globe-label globe-label-east">{activeLocations.length} TRACKED RELAYS</div>
        <div className="globe-map-hint">PINCH TO ZOOM · DRAG TO ROTATE · TAP NODE BELOW</div>
      </div>

      <div
        className="grid grid-cols-2 gap-2 border-t border-border bg-card/80 p-3 sm:grid-cols-3 sm:p-4"
        aria-label="Relay node quick selector"
      >
        {activeLocations.map((location) => {
          const isSelected = labelNodeId === location.id
          return (
            <button
              key={location.id}
              type="button"
              onClick={() => onSelect(location)}
              className={`flex min-h-11 flex-col items-start justify-center rounded-lg border px-3 py-2 text-left transition-colors ${
                isSelected
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border bg-background/60 text-muted-foreground hover:border-primary/50 hover:text-foreground"
              }`}
            >
              <span className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-foreground">
                <span
                  className="inline-block size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: statusColors[location.telemetryStatus] }}
                  aria-hidden="true"
                />
                {location.id}
              </span>
              <span className="mt-0.5 text-xs text-muted-foreground">{location.name}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export { activeLocations }
export type { TelemetryNode, TelemetryStatus }
