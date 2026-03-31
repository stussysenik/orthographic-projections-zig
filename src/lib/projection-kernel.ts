import type { ProjectionEnvelope } from '../types'
import { projectVertexForView } from './view-config'

type OrthographicView = 'front' | 'top' | 'right'

type WasmExports = {
  memory: WebAssembly.Memory
  alloc: (size: number) => number
  reset: () => void
  project_bounds: (
    verticesPtr: number,
    vertexFloatCount: number,
    axis: number,
    outPtr: number,
  ) => void
}

type ProjectionKernel = {
  mode: 'typescript' | 'zig-wasm'
  projectBounds: (
    vertices: Float32Array,
    viewId: OrthographicView,
  ) => ProjectionEnvelope
}

function envelopeFromExtents(
  minU: number,
  maxU: number,
  minV: number,
  maxV: number,
): ProjectionEnvelope {
  return {
    minU,
    maxU,
    minV,
    maxV,
    width: maxU - minU,
    height: maxV - minV,
  }
}

function axisId(viewId: OrthographicView) {
  switch (viewId) {
    case 'top':
      return 1
    case 'right':
      return 2
    case 'front':
    default:
      return 0
  }
}

function projectBoundsInTypeScript(
  vertices: Float32Array,
  viewId: OrthographicView,
) {
  if (vertices.length < 3) {
    return envelopeFromExtents(0, 0, 0, 0)
  }

  let minU = Number.POSITIVE_INFINITY
  let maxU = Number.NEGATIVE_INFINITY
  let minV = Number.POSITIVE_INFINITY
  let maxV = Number.NEGATIVE_INFINITY

  for (let index = 0; index < vertices.length; index += 3) {
    const { u, v } = projectVertexForView(
      viewId,
      vertices[index],
      vertices[index + 1],
      vertices[index + 2],
    )

    if (u < minU) minU = u
    if (u > maxU) maxU = u
    if (v < minV) minV = v
    if (v > maxV) maxV = v
  }

  return envelopeFromExtents(minU, maxU, minV, maxV)
}

export function createTypeScriptKernel(): ProjectionKernel {
  return {
    mode: 'typescript',
    projectBounds: projectBoundsInTypeScript,
  }
}

function projectBoundsInWasm(
  exports: WasmExports,
  vertices: Float32Array,
  viewId: OrthographicView,
) {
  exports.reset()

  const verticesPtr = exports.alloc(vertices.byteLength)
  const outputPtr = exports.alloc(Float32Array.BYTES_PER_ELEMENT * 4)

  if (!verticesPtr || !outputPtr) {
    return projectBoundsInTypeScript(vertices, viewId)
  }

  const memory = exports.memory.buffer
  new Float32Array(memory, verticesPtr, vertices.length).set(vertices)

  exports.project_bounds(verticesPtr, vertices.length, axisId(viewId), outputPtr)

  const output = new Float32Array(memory, outputPtr, 4)
  return envelopeFromExtents(output[0], output[1], output[2], output[3])
}

export async function loadProjectionKernel(): Promise<ProjectionKernel> {
  try {
    const response = await fetch('/wasm/projection_kernel.wasm')
    if (!response.ok) {
      throw new Error('WASM kernel not available')
    }

    const source = await response.arrayBuffer()
    const { instance } = await WebAssembly.instantiate(source)
    const exports = instance.exports as unknown as WasmExports

    if (!(exports.memory instanceof WebAssembly.Memory)) {
      throw new Error('WASM memory export missing')
    }

    return {
      mode: 'zig-wasm',
      projectBounds: (vertices, viewId) =>
        projectBoundsInWasm(exports, vertices, viewId),
    }
  } catch {
    return createTypeScriptKernel()
  }
}

export function computeProjectionEnvelopes(
  vertices: Float32Array,
  projectBounds: ProjectionKernel['projectBounds'],
) {
  return {
    front: projectBounds(vertices, 'front'),
    top: projectBounds(vertices, 'top'),
    right: projectBounds(vertices, 'right'),
  }
}
