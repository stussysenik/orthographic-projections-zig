import type * as THREE from 'three'

export type ProjectionStandard = 'third-angle' | 'first-angle'
export type ViewId = 'front' | 'top' | 'right' | 'iso'
export type DisplayMode = 'technical' | 'hybrid' | 'solid'

export type ProjectionEnvelope = {
  minU: number
  maxU: number
  minV: number
  maxV: number
  width: number
  height: number
}

export type FlatMesh = {
  id: string
  geometry: THREE.BufferGeometry
  edges: THREE.EdgesGeometry
}

export type ModelStats = {
  meshCount: number
  triangleCount: number
  vertexCount: number
  size: THREE.Vector3
  center: THREE.Vector3
  radius: number
  maxDimension: number
}

export type LoadedModel = {
  label: string
  format: string
  meshes: FlatMesh[]
  vertices: Float32Array
  stats: ModelStats
}

export type ViewSpecEntry = {
  id: ViewId
  title: string
  row: number
  column: number
}

export type ViewSpecRecord = {
  label: string
  convention: string
  note: string
  views: ViewSpecEntry[]
}
