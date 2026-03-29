'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { useRouter, usePathname, useParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import OBSWebSocket from 'obs-websocket-js'
import { useAuth } from '../../../contexts/AuthContext'
import { AppHeader } from '../../../components/AppHeader'
import { ObsInstance, getObsInstance } from '../../../lib/api'

interface SceneInfo {
  sceneName: string
  sceneUuid: string
  sceneIndex: number
}

interface InputInfo {
  inputName: string
  inputUuid: string
  inputKind: string
  muted?: boolean
  volume?: number
}

interface SceneItemInfo {
  sceneItemId: number
  sourceName: string
  sceneItemEnabled: boolean
}

export default function ObsInstanceDetailPage() {
  const t = useTranslations('ObsInstanceDetail')
  const { user, accessToken, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const params = useParams()
  const id = params.id as string

  const obsRef = useRef<OBSWebSocket | null>(null)
  const [instance, setInstance] = useState<ObsInstance | null>(null)
  const [connected, setConnected] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [scenes, setScenes] = useState<SceneInfo[]>([])
  const [currentScene, setCurrentScene] = useState('')
  const [inputs, setInputs] = useState<InputInfo[]>([])
  const [sceneItems, setSceneItems] = useState<SceneItemInfo[]>([])

  const [streaming, setStreaming] = useState(false)
  const [recording, setRecording] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.push(`/signin?callbackUrl=${pathname}`)
    }
  }, [user, loading, router, pathname])

  useEffect(() => {
    if (!loading && user && accessToken && id) {
      getObsInstance(accessToken, id).then(setInstance).catch(() => {
        setError(t('instanceNotFound'))
      })
    }
  }, [loading, user, accessToken, id, t])

  const loadState = useCallback(async (obs: OBSWebSocket) => {
    try {
      const sceneList = await obs.call('GetSceneList')
      setScenes(sceneList.scenes as unknown as SceneInfo[])
      setCurrentScene(sceneList.currentProgramSceneName)

      const inputList = await obs.call('GetInputList')
      const enriched: InputInfo[] = []
      for (const inp of inputList.inputs as unknown as InputInfo[]) {
        try {
          const { inputMuted } = await obs.call('GetInputMute', { inputName: inp.inputName })
          const { inputVolumeMul } = await obs.call('GetInputVolume', { inputName: inp.inputName })
          enriched.push({ ...inp, muted: inputMuted, volume: inputVolumeMul })
        } catch {
          enriched.push(inp)
        }
      }
      setInputs(enriched)

      if (sceneList.currentProgramSceneName) {
        const items = await obs.call('GetSceneItemList', { sceneName: sceneList.currentProgramSceneName })
        setSceneItems(items.sceneItems as unknown as SceneItemInfo[])
      }

      try {
        const streamStatus = await obs.call('GetStreamStatus')
        setStreaming(streamStatus.outputActive)
      } catch { /* ignore */ }
      try {
        const recordStatus = await obs.call('GetRecordStatus')
        setRecording(recordStatus.outputActive)
      } catch { /* ignore */ }
    } catch {
      /* ignore individual failures */
    }
  }, [])

  const handleConnect = useCallback(async () => {
    if (!instance) return
    setConnecting(true)
    setError(null)

    const obs = new OBSWebSocket()
    obsRef.current = obs

    obs.on('CurrentProgramSceneChanged', (data) => {
      setCurrentScene(data.sceneName)
      obs.call('GetSceneItemList', { sceneName: data.sceneName }).then((res) => {
        setSceneItems(res.sceneItems as unknown as SceneItemInfo[])
      }).catch(() => {})
    })

    obs.on('SceneListChanged', (data) => {
      setScenes(data.scenes as unknown as SceneInfo[])
    })

    obs.on('InputMuteStateChanged', (data) => {
      setInputs((prev) =>
        prev.map((inp) =>
          inp.inputName === data.inputName ? { ...inp, muted: data.inputMuted } : inp
        )
      )
    })

    obs.on('InputVolumeChanged', (data) => {
      setInputs((prev) =>
        prev.map((inp) =>
          inp.inputName === data.inputName ? { ...inp, volume: data.inputVolumeMul } : inp
        )
      )
    })

    obs.on('StreamStateChanged', (data) => {
      setStreaming(data.outputActive)
    })

    obs.on('RecordStateChanged', (data) => {
      setRecording(data.outputActive)
    })

    obs.on('SceneItemEnableStateChanged', (data) => {
      setSceneItems((prev) =>
        prev.map((item) =>
          item.sceneItemId === data.sceneItemId
            ? { ...item, sceneItemEnabled: data.sceneItemEnabled }
            : item
        )
      )
    })

    obs.on('ConnectionClosed', () => {
      setConnected(false)
    })

    try {
      const url = `ws://${instance.host}:${instance.port}`
      await obs.connect(url, instance.password ?? undefined, { rpcVersion: 1 })
      setConnected(true)
      await loadState(obs)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('connectionFailed'))
    } finally {
      setConnecting(false)
    }
  }, [instance, loadState, t])

  const handleDisconnect = useCallback(() => {
    obsRef.current?.disconnect()
    obsRef.current = null
    setConnected(false)
    setScenes([])
    setCurrentScene('')
    setInputs([])
    setSceneItems([])
    setStreaming(false)
    setRecording(false)
  }, [])

  useEffect(() => {
    return () => {
      obsRef.current?.disconnect()
    }
  }, [])

  async function handleSwitchScene(sceneName: string) {
    try {
      await obsRef.current?.call('SetCurrentProgramScene', { sceneName })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorFallback'))
    }
  }

  async function handleToggleMute(inputName: string) {
    try {
      await obsRef.current?.call('ToggleInputMute', { inputName })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorFallback'))
    }
  }

  async function handleVolumeChange(inputName: string, value: number) {
    setInputs((prev) =>
      prev.map((inp) => (inp.inputName === inputName ? { ...inp, volume: value } : inp))
    )
    try {
      await obsRef.current?.call('SetInputVolume', { inputName, inputVolumeMul: value })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorFallback'))
    }
  }

  async function handleToggleSceneItem(sceneItemId: number, enabled: boolean) {
    try {
      await obsRef.current?.call('SetSceneItemEnabled', {
        sceneName: currentScene,
        sceneItemId,
        sceneItemEnabled: !enabled,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorFallback'))
    }
  }

  async function handleToggleStream() {
    try {
      await obsRef.current?.call('ToggleStream')
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorFallback'))
    }
  }

  async function handleToggleRecord() {
    try {
      await obsRef.current?.call('ToggleRecord')
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorFallback'))
    }
  }

  if (loading || !user) return null

  return (
    <div className="dashboard">
      <AppHeader />

      <main className="dashboard-body">
        <div className="obs-detail-header">
          <a href="/obs-instances" className="obs-back-link">
            {t('backToList')}
          </a>
          <h1 className="card-title">{instance?.displayName ?? '…'}</h1>
          {instance && (
            <span className="obs-instance-host">
              {instance.host}:{instance.port}
            </span>
          )}
        </div>

        {error && <p className="error-msg">{error}</p>}

        <div className="obs-connection-bar">
          {connected ? (
            <button className="btn-danger" onClick={handleDisconnect}>
              {t('disconnect')}
            </button>
          ) : (
            <button
              className="btn-primary obs-connect-btn"
              onClick={handleConnect}
              disabled={connecting || !instance}
            >
              {connecting ? t('connecting') : t('connect')}
            </button>
          )}
          <span className={`obs-status ${connected ? 'obs-status-connected' : 'obs-status-disconnected'}`}>
            {connected ? t('statusConnected') : t('statusDisconnected')}
          </span>
        </div>

        {connected && (
          <div className="obs-controls">
            {/* Stream & Record */}
            <section className="obs-section">
              <h2 className="obs-section-title">{t('output')}</h2>
              <div className="obs-output-buttons">
                <button
                  className={`obs-output-btn ${streaming ? 'obs-output-active' : ''}`}
                  onClick={handleToggleStream}
                >
                  {streaming ? t('stopStream') : t('startStream')}
                </button>
                <button
                  className={`obs-output-btn ${recording ? 'obs-output-active' : ''}`}
                  onClick={handleToggleRecord}
                >
                  {recording ? t('stopRecord') : t('startRecord')}
                </button>
              </div>
            </section>

            {/* Scenes */}
            <section className="obs-section">
              <h2 className="obs-section-title">{t('scenes')}</h2>
              <div className="obs-scene-grid">
                {scenes.map((scene) => (
                  <button
                    key={scene.sceneUuid}
                    className={`obs-scene-btn ${scene.sceneName === currentScene ? 'obs-scene-btn-active' : ''}`}
                    onClick={() => handleSwitchScene(scene.sceneName)}
                  >
                    {scene.sceneName}
                  </button>
                ))}
              </div>
            </section>

            {/* Scene Items (Sources) */}
            {sceneItems.length > 0 && (
              <section className="obs-section">
                <h2 className="obs-section-title">{t('sources')}</h2>
                <ul className="items-list">
                  {sceneItems.map((item) => (
                    <li key={item.sceneItemId} className="item-row">
                      <span className="item-name">{item.sourceName}</span>
                      <button
                        className={`obs-toggle-btn ${item.sceneItemEnabled ? 'obs-toggle-on' : 'obs-toggle-off'}`}
                        onClick={() => handleToggleSceneItem(item.sceneItemId, item.sceneItemEnabled)}
                      >
                        {item.sceneItemEnabled ? t('visible') : t('hidden')}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Audio Inputs */}
            {inputs.length > 0 && (
              <section className="obs-section">
                <h2 className="obs-section-title">{t('audioMixer')}</h2>
                <ul className="items-list">
                  {inputs.map((inp) => (
                    <li key={inp.inputUuid} className="item-row obs-audio-row">
                      <span className="item-name">{inp.inputName}</span>
                      <div className="obs-audio-controls">
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.01}
                          value={inp.volume ?? 1}
                          onChange={(e) => handleVolumeChange(inp.inputName, Number(e.target.value))}
                          className="obs-volume-slider"
                        />
                        <button
                          className={`obs-mute-btn ${inp.muted ? 'obs-muted' : ''}`}
                          onClick={() => handleToggleMute(inp.inputName)}
                        >
                          {inp.muted ? t('unmute') : t('mute')}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
