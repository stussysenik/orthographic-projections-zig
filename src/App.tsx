import {
  type ChangeEvent,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from 'react'
import sheetSpecJson from './generated/view-spec.json'
import { ProjectionViewport } from './components/ProjectionViewport'
import {
  createSampleLoadedModel,
  disposeLoadedModel,
  loadModelFromFile,
  loadModelFromUrl,
} from './lib/model-data'
import {
  computeProjectionEnvelopes,
  createTypeScriptKernel,
  loadProjectionKernel,
} from './lib/projection-kernel'
import type {
  DisplayMode,
  LoadedModel,
  ProjectionEnvelope,
  ProjectionStandard,
  ViewSpecRecord,
} from './types'

const sheetSpec = sheetSpecJson as {
  standards: Record<ProjectionStandard, ViewSpecRecord>
}

function formatScalar(value: number) {
  if (!Number.isFinite(value)) {
    return '0.000'
  }

  return value >= 10 ? value.toFixed(2) : value.toFixed(3)
}

function projectionLabel(
  layout: ViewSpecRecord,
  kernelMode: 'typescript' | 'zig-wasm',
) {
  const kernelLabel =
    kernelMode === 'zig-wasm'
      ? 'Zig/WASM envelope kernel'
      : 'TypeScript envelope kernel'

  return `${layout.label} · ${layout.convention} · ${kernelLabel}`
}

function envelopeRows(
  envelopes: Record<'front' | 'top' | 'right', ProjectionEnvelope>,
) {
  return [
    { id: 'front', label: 'Front', data: envelopes.front },
    { id: 'top', label: 'Top', data: envelopes.top },
    { id: 'right', label: 'Right', data: envelopes.right },
  ] as const
}

function App() {
  const [model, setModel] = useState<LoadedModel>(() => createSampleLoadedModel())
  const [displayMode, setDisplayMode] = useState<DisplayMode>('technical')
  const [projectionStandard, setProjectionStandard] =
    useState<ProjectionStandard>('third-angle')
  const [sheetScale, setSheetScale] = useState(1)
  const [kernel, setKernel] = useState(() => createTypeScriptKernel())
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState(
    'Reference bracket loaded. Canonical views are locked.',
  )
  const [isLoading, setIsLoading] = useState(false)
  const [, startTransition] = useTransition()

  useEffect(() => {
    let isCancelled = false

    void loadProjectionKernel().then((nextKernel) => {
      if (!isCancelled) {
        setKernel(nextKernel)
      }
    })

    return () => {
      isCancelled = true
    }
  }, [])

  useEffect(() => {
    return () => {
      disposeLoadedModel(model)
    }
  }, [model])

  const layout = sheetSpec.standards[projectionStandard]

  const envelopes = useMemo(
    () => computeProjectionEnvelopes(model.vertices, kernel.projectBounds),
    [kernel, model.vertices],
  )

  const applyLoadedModel = (nextModel: LoadedModel, message: string) => {
    startTransition(() => {
      setModel(nextModel)
      setSheetScale(1)
      setStatusMessage(message)
    })
  }

  const handleModelUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const [file] = event.target.files ?? []
    event.target.value = ''

    if (!file) {
      return
    }

    setIsLoading(true)
    setErrorMessage(null)
    setStatusMessage(`Loading ${file.name}...`)

    try {
      const nextModel = await loadModelFromFile(file)
      applyLoadedModel(nextModel, `${file.name} loaded. Orthographic sheet refreshed.`)
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'The selected model could not be parsed.'

      setErrorMessage(message)
      setStatusMessage('Import failed. The previous model is still active.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSampleLoad = async (url: string, fileName: string, label: string) => {
    setIsLoading(true)
    setErrorMessage(null)
    setStatusMessage(`Loading ${label}...`)

    try {
      const nextModel = await loadModelFromUrl(url, fileName)
      applyLoadedModel(nextModel, `${label} loaded. Orthographic sheet refreshed.`)
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'The sample model could not be loaded.'

      setErrorMessage(message)
      setStatusMessage('Sample import failed. The previous model is still active.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSampleReset = () => {
    setErrorMessage(null)
    applyLoadedModel(
      createSampleLoadedModel(),
      'Reference bracket restored. Views remain rotation-locked.',
    )
  }

  return (
    <main className="app-shell">
      <div className="workbench">
        <header className="app-header">
          <div className="title-block">
            <p className="eyebrow">Orthographic CAD Workbench</p>
            <h1>Projection-first model review for front, top, and right views.</h1>
            <p className="subtitle">
              This workbench keeps the model locked to canonical projection planes.
              It is built for sheet-style reading, not orbit-first presentation.
            </p>
          </div>

          <div className="status-block">
            <span className="status-chip">
              {projectionLabel(layout, kernel.mode)}
            </span>
            <span className="status-chip">{model.label}</span>
            <span className="status-chip">
              {isLoading ? 'Parsing model...' : 'Rotation disabled'}
            </span>
          </div>
        </header>

        <section className="toolbar" aria-label="Workbench controls">
          <div className="control-group">
            <p className="control-label">Projection Standard</p>
            <div className="segmented">
              <button
                type="button"
                data-active={projectionStandard === 'third-angle'}
                onClick={() => setProjectionStandard('third-angle')}
              >
                Third-angle
              </button>
              <button
                type="button"
                data-active={projectionStandard === 'first-angle'}
                onClick={() => setProjectionStandard('first-angle')}
              >
                First-angle
              </button>
            </div>
            <p className="control-note">{layout.note}</p>
          </div>

          <div className="control-group">
            <p className="control-label">Display Mode</p>
            <div className="segmented">
              <button
                type="button"
                data-active={displayMode === 'technical'}
                onClick={() => setDisplayMode('technical')}
              >
                Technical
              </button>
              <button
                type="button"
                data-active={displayMode === 'hybrid'}
                onClick={() => setDisplayMode('hybrid')}
              >
                Hybrid
              </button>
              <button
                type="button"
                data-active={displayMode === 'solid'}
                onClick={() => setDisplayMode('solid')}
              >
                Solid
              </button>
            </div>
            <p className="control-note">
              Technical mode emphasizes edge reading. The axonometric reference
              remains shaded for context.
            </p>
          </div>

          <div className="control-group">
            <div className="range-header">
              <p className="control-label">Sheet Scale</p>
              <span className="range-value">{sheetScale.toFixed(2)}x</span>
            </div>
            <input
              aria-label="Sheet scale"
              className="range-input"
              type="range"
              min="0.75"
              max="1.6"
              step="0.05"
              value={sheetScale}
              onChange={(event) => setSheetScale(Number(event.target.value))}
            />
            <div className="segmented">
              <button type="button" onClick={() => setSheetScale(0.9)}>
                Tight
              </button>
              <button type="button" onClick={() => setSheetScale(1)}>
                Fit
              </button>
              <button type="button" onClick={() => setSheetScale(1.25)}>
                Open
              </button>
            </div>
          </div>

          <div className="control-group">
            <p className="control-label">Model Input</p>
            <div className="segmented">
              <label className="upload-button">
                <input
                  accept=".glb,.gltf,.obj,.stl,.ply"
                  type="file"
                  onChange={handleModelUpload}
                />
                Import model
              </label>
              <button type="button" onClick={handleSampleReset}>
                Reset sample
              </button>
            </div>
            <div className="segmented">
              <button
                type="button"
                onClick={() =>
                  void handleSampleLoad(
                    '/samples/stepped-block.obj',
                    'stepped-block.obj',
                    'Stepped block OBJ',
                  )
                }
              >
                Demo OBJ
              </button>
              <button
                type="button"
                onClick={() =>
                  void handleSampleLoad(
                    '/samples/wedge-bracket.stl',
                    'wedge-bracket.stl',
                    'Wedge bracket STL',
                  )
                }
              >
                Demo STL
              </button>
            </div>
            <p className="control-note">
              Recommended: GLB for complete geometry packages.
            </p>
          </div>
        </section>

        {(errorMessage || statusMessage) && (
          <section className="message-strip" aria-live="polite">
            <p>{statusMessage}</p>
            {errorMessage && <p className="message-strip__error">{errorMessage}</p>}
          </section>
        )}

        <div className="main-layout">
          <section className="sheet">
            <div className="sheet-grid">
              {layout.views.map((view) => {
                const envelope =
                  view.id === 'iso'
                    ? null
                    : envelopes[view.id as keyof typeof envelopes]

                return (
                  <article
                    key={view.id}
                    className="projection-panel"
                    style={{ gridColumn: view.column, gridRow: view.row }}
                  >
                    <div className="projection-panel__header">
                      <div>
                        <p className="projection-panel__eyebrow">
                          {view.id === 'iso' ? 'Reference' : layout.label}
                        </p>
                        <h2>{view.title}</h2>
                      </div>
                      <p className="projection-panel__meta">
                        {view.id === 'front' && 'Width / Height'}
                        {view.id === 'top' && 'Width / Depth'}
                        {view.id === 'right' && 'Depth / Height'}
                        {view.id === 'iso' && 'Axonometric'}
                      </p>
                    </div>

                    <div className="projection-panel__guides" aria-hidden="true">
                      <span className="projection-panel__guide projection-panel__guide--horizontal"></span>
                      <span className="projection-panel__guide projection-panel__guide--vertical"></span>
                    </div>

                    <ProjectionViewport
                      displayMode={displayMode}
                      model={model}
                      scale={sheetScale}
                      viewId={view.id}
                    />

                    <div className="projection-panel__footer">
                      <span>
                        {view.id === 'iso'
                          ? 'Reference volume'
                          : `${formatScalar(envelope?.width ?? 0)} × ${formatScalar(
                              envelope?.height ?? 0,
                            )}`}
                      </span>
                      <span>{model.format}</span>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

          <aside className="sidebar">
            <section className="info-card">
              <p className="card-label">Current Model</p>
              <h2>{model.label}</h2>
              <p className="card-copy">
                Fixed orthographic cameras are derived from the model envelope.
                Layout shifts between first-angle and third-angle without changing
                the actual projected viewpoint.
              </p>

              <div className="stat-grid">
                <div className="stat-tile">
                  <span className="stat-label">Meshes</span>
                  <strong>{model.stats.meshCount}</strong>
                </div>
                <div className="stat-tile">
                  <span className="stat-label">Triangles</span>
                  <strong>{model.stats.triangleCount.toLocaleString()}</strong>
                </div>
                <div className="stat-tile">
                  <span className="stat-label">Width</span>
                  <strong>{formatScalar(model.stats.size.x)}</strong>
                </div>
                <div className="stat-tile">
                  <span className="stat-label">Height</span>
                  <strong>{formatScalar(model.stats.size.y)}</strong>
                </div>
                <div className="stat-tile">
                  <span className="stat-label">Depth</span>
                  <strong>{formatScalar(model.stats.size.z)}</strong>
                </div>
                <div className="stat-tile">
                  <span className="stat-label">Units</span>
                  <strong>Model units</strong>
                </div>
              </div>
            </section>

            <section className="info-card">
              <p className="card-label">Projected Envelopes</p>
              <ul className="envelope-list">
                {envelopeRows(envelopes).map((entry) => (
                  <li key={entry.id}>
                    <div>
                      <strong>{entry.label}</strong>
                      <span>
                        {formatScalar(entry.data.width)} ×{' '}
                        {formatScalar(entry.data.height)}
                      </span>
                    </div>
                    <p>
                      U: {formatScalar(entry.data.minU)} to{' '}
                      {formatScalar(entry.data.maxU)} · V:{' '}
                      {formatScalar(entry.data.minV)} to{' '}
                      {formatScalar(entry.data.maxV)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="info-card">
              <p className="card-label">Tooling Split</p>
              <ul className="stack-list">
                <li>React + Three.js render the locked projection sheet.</li>
                <li>Common Lisp generates the projection-layout contract.</li>
                <li>Zig/WASM handles fast envelope math inside the browser.</li>
                <li>Julia is reserved for PCA, tolerances, and mesh analytics.</li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </main>
  )
}

export default App
