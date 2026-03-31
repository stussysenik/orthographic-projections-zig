import { OrthographicCamera } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { getCameraPose, getProjectedSpan } from '../lib/view-config'
import type { DisplayMode, LoadedModel, ViewId } from '../types'

type ProjectionViewportProps = {
  displayMode: DisplayMode
  model: LoadedModel
  scale: number
  viewId: ViewId
}

type CameraRigProps = {
  bounds: LoadedModel['stats']
  scale: number
  viewId: ViewId
}

function CameraRig({ bounds, scale, viewId }: CameraRigProps) {
  const cameraRef = useRef<THREE.OrthographicCamera | null>(null)
  const { size, invalidate } = useThree()
  const sizeX = bounds.size.x
  const sizeY = bounds.size.y
  const sizeZ = bounds.size.z

  useLayoutEffect(() => {
    const camera = cameraRef.current
    if (!camera) {
      return
    }

    const span = getProjectedSpan(viewId, new THREE.Vector3(sizeX, sizeY, sizeZ))
    const fitPadding = viewId === 'iso' ? 1.2 : 1.12
    const zoom = Math.min(
      size.width / Math.max(span.width * fitPadding, 1),
      size.height / Math.max(span.height * fitPadding, 1),
    )
    const distance = Math.max(bounds.radius * 3.2, bounds.maxDimension * 1.8, 8)
    const pose = getCameraPose(viewId, distance)

    camera.position.copy(pose.position)
    camera.up.copy(pose.up)
    camera.near = 0.01
    camera.far = distance * 5
    camera.zoom = Math.max(zoom * scale, 0.01)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    invalidate()
  }, [
    bounds.maxDimension,
    bounds.radius,
    sizeX,
    sizeY,
    sizeZ,
    invalidate,
    scale,
    size.height,
    size.width,
    viewId,
  ])

  return <OrthographicCamera ref={cameraRef} makeDefault position={[0, 0, 10]} />
}

function SceneContents({
  displayMode,
  model,
  scale,
  viewId,
}: ProjectionViewportProps) {
  const effectiveDisplayMode =
    viewId === 'iso' && displayMode === 'technical' ? 'hybrid' : displayMode

  return (
    <>
      <color attach="background" args={[viewId === 'iso' ? '#ece6db' : '#f8f4eb']} />
      <CameraRig bounds={model.stats} scale={scale} viewId={viewId} />
      {effectiveDisplayMode !== 'technical' && (
        <>
          <ambientLight intensity={1.18} />
          <directionalLight intensity={1.45} position={[7, 8, 4]} />
          <directionalLight intensity={0.35} position={[-8, -5, -3]} />
        </>
      )}

      <group
        position={[
          -model.stats.center.x,
          -model.stats.center.y,
          -model.stats.center.z,
        ]}
      >
        {model.meshes.map((mesh) => (
          <group key={mesh.id}>
            {effectiveDisplayMode !== 'technical' && (
              <mesh geometry={mesh.geometry}>
                <meshStandardMaterial
                  color={viewId === 'iso' ? '#8ba39d' : '#a3b7b0'}
                  flatShading
                  metalness={0.05}
                  roughness={0.88}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
            {effectiveDisplayMode !== 'solid' && (
              <lineSegments geometry={mesh.edges}>
                <lineBasicMaterial color="#122724" toneMapped={false} />
              </lineSegments>
            )}
          </group>
        ))}
      </group>
    </>
  )
}

export function ProjectionViewport(props: ProjectionViewportProps) {
  return (
    <Canvas
      orthographic
      dpr={[1, 2]}
      frameloop="demand"
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <SceneContents {...props} />
    </Canvas>
  )
}
