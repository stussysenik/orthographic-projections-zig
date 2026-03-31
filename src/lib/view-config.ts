import * as THREE from 'three'
import type { ViewId } from '../types'

export function getProjectedSpan(viewId: ViewId, size: THREE.Vector3) {
  switch (viewId) {
    case 'top':
      return { width: Math.max(size.x, 1), height: Math.max(size.z, 1) }
    case 'right':
      return { width: Math.max(size.z, 1), height: Math.max(size.y, 1) }
    case 'iso': {
      const diagonal = size.x + size.z
      return {
        width: Math.max(diagonal * 0.9, size.x, size.z, 1),
        height: Math.max(size.y + diagonal * 0.38, 1),
      }
    }
    case 'front':
    default:
      return { width: Math.max(size.x, 1), height: Math.max(size.y, 1) }
  }
}

export function getCameraPose(viewId: ViewId, distance: number) {
  switch (viewId) {
    case 'top':
      return {
        position: new THREE.Vector3(0, distance, 0),
        up: new THREE.Vector3(0, 0, -1),
      }
    case 'right':
      return {
        position: new THREE.Vector3(distance, 0, 0),
        up: new THREE.Vector3(0, 1, 0),
      }
    case 'iso':
      return {
        position: new THREE.Vector3(distance, distance * 0.82, distance),
        up: new THREE.Vector3(0, 1, 0),
      }
    case 'front':
    default:
      return {
        position: new THREE.Vector3(0, 0, distance),
        up: new THREE.Vector3(0, 1, 0),
      }
  }
}

export function projectVertexForView(
  viewId: 'front' | 'top' | 'right',
  x: number,
  y: number,
  z: number,
) {
  switch (viewId) {
    case 'top':
      return { u: x, v: -z }
    case 'right':
      return { u: -z, v: y }
    case 'front':
    default:
      return { u: x, v: y }
  }
}
