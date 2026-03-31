import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import type { FlatMesh, LoadedModel } from '../types'

function createReferenceBracket() {
  const group = new THREE.Group()
  const material = new THREE.MeshStandardMaterial({ color: '#9eb2ab' })

  const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 3.2), material)
  base.position.set(0, -1.15, 0)

  const web = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.3, 3.2), material)
  web.position.set(-2.15, 0.3, 0)

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.45, 1.55), material)
  shelf.position.set(-0.8, 0.15, 0)

  const bossA = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.65, 32),
    material,
  )
  bossA.rotation.x = Math.PI / 2
  bossA.position.set(1.3, -0.92, 0.84)

  const bossB = bossA.clone()
  bossB.position.z = -0.84

  const rib = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.65), material)
  rib.rotation.z = Math.PI / 5.6
  rib.position.set(-1.22, -0.2, 0)

  group.add(base, web, shelf, bossA, bossB, rib)
  group.name = 'Reference bracket'

  return group
}

function triangleCountForGeometry(geometry: THREE.BufferGeometry) {
  if (geometry.index) {
    return Math.floor(geometry.index.count / 3)
  }

  const position = geometry.getAttribute('position')
  return Math.floor(position.count / 3)
}

function toFloat32Array(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
) {
  if (attribute.array instanceof Float32Array) {
    return attribute.array
  }

  return new Float32Array(attribute.array)
}

function buildLoadedModel(
  object: THREE.Object3D,
  format: string,
  label: string,
): LoadedModel {
  object.updateWorldMatrix(true, true)

  const meshes: FlatMesh[] = []
  const bounds = new THREE.Box3()
  const vertexChunks: Float32Array[] = []
  let floatCount = 0
  let triangleCount = 0
  let meshCount = 0

  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh) || !(child.geometry instanceof THREE.BufferGeometry)) {
      return
    }

    const bakedGeometry = child.geometry.clone()
    bakedGeometry.applyMatrix4(child.matrixWorld)

    const position = bakedGeometry.getAttribute('position')
    if (!position) {
      return
    }

    const positions = toFloat32Array(position)

    if (!(position.array instanceof Float32Array)) {
      bakedGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    }

    if (!bakedGeometry.getAttribute('normal')) {
      bakedGeometry.computeVertexNormals()
    }

    bakedGeometry.computeBoundingBox()
    if (bakedGeometry.boundingBox) {
      bounds.union(bakedGeometry.boundingBox)
    }

    triangleCount += triangleCountForGeometry(bakedGeometry)
    meshCount += 1
    floatCount += positions.length
    vertexChunks.push(positions)
    meshes.push({
      id: `${label}-${meshCount}`,
      geometry: bakedGeometry,
      edges: new THREE.EdgesGeometry(bakedGeometry, 30),
    })
  })

  if (meshes.length === 0 || bounds.isEmpty()) {
    throw new Error('No mesh geometry was found in this file.')
  }

  const vertices = new Float32Array(floatCount)
  let offset = 0
  for (const chunk of vertexChunks) {
    vertices.set(chunk, offset)
    offset += chunk.length
  }

  const size = bounds.getSize(new THREE.Vector3())
  const center = bounds.getCenter(new THREE.Vector3())
  const radius = Math.max(center.distanceTo(bounds.max), center.distanceTo(bounds.min), 1)

  return {
    label,
    format,
    meshes,
    vertices,
    stats: {
      meshCount,
      triangleCount,
      vertexCount: Math.floor(vertices.length / 3),
      size,
      center,
      radius,
      maxDimension: Math.max(size.x, size.y, size.z, 1),
    },
  }
}

async function parseGltf(file: File) {
  const loader = new GLTFLoader()
  const extension = file.name.split('.').pop()?.toLowerCase()
  const source =
    extension === 'gltf' ? await file.text() : await file.arrayBuffer()

  return new Promise<THREE.Object3D>((resolve, reject) => {
    loader.parse(
      source,
      '',
      (gltf) => resolve(gltf.scene),
      (error) => reject(error),
    )
  })
}

async function parseStl(file: File) {
  const loader = new STLLoader()
  const arrayBuffer = await file.arrayBuffer()
  const geometry = loader.parse(arrayBuffer)
  geometry.computeVertexNormals()
  return new THREE.Mesh(geometry)
}

async function parsePly(file: File) {
  const loader = new PLYLoader()
  const arrayBuffer = await file.arrayBuffer()
  const geometry = loader.parse(arrayBuffer)
  geometry.computeVertexNormals()
  return new THREE.Mesh(geometry)
}

async function parseObj(file: File) {
  const loader = new OBJLoader()
  const text = await file.text()
  return loader.parse(text)
}

export function createSampleLoadedModel() {
  return buildLoadedModel(
    createReferenceBracket(),
    'PROCEDURAL',
    'Reference bracket',
  )
}

export async function loadModelFromFile(file: File) {
  const extension = file.name.split('.').pop()?.toLowerCase()

  if (!extension) {
    throw new Error('The selected file has no recognizable extension.')
  }

  let object: THREE.Object3D
  switch (extension) {
    case 'glb':
    case 'gltf':
      object = await parseGltf(file)
      break
    case 'obj':
      object = await parseObj(file)
      break
    case 'stl':
      object = await parseStl(file)
      break
    case 'ply':
      object = await parsePly(file)
      break
    default:
      throw new Error(
        `Unsupported file type ".${extension}". Try GLB, embedded GLTF, OBJ, STL, or PLY.`,
      )
  }

  const label = file.name.replace(/\.[^.]+$/, '')
  return buildLoadedModel(object, extension.toUpperCase(), label)
}

export async function loadModelFromUrl(
  url: string,
  fileName: string,
) {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Unable to load sample model from ${url}.`)
  }

  const blob = await response.blob()
  const file = new File([blob], fileName, { type: blob.type || 'application/octet-stream' })
  return loadModelFromFile(file)
}

export function disposeLoadedModel(model: LoadedModel) {
  for (const mesh of model.meshes) {
    mesh.geometry.dispose()
    mesh.edges.dispose()
  }
}
