'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useAuth } from '../../contexts/AuthContext'
import { AppHeader } from '../../components/AppHeader'
import { ObsInstance, getObsInstances, createObsInstance, deleteObsInstance } from '../../lib/api'

const DEFAULT_PORT = 4455
const COMMON_PORTS = [4455, 4444]

export default function ObsInstancesPage() {
  const t = useTranslations('ObsInstances')
  const { user, accessToken, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  const [instances, setInstances] = useState<ObsInstance[]>([])
  const [displayName, setDisplayName] = useState('')
  const [host, setHost] = useState('')
  const [port, setPort] = useState(DEFAULT_PORT)
  const [portMode, setPortMode] = useState<'select' | 'custom'>('select')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!loading && !user) {
      router.push(`/signin?callbackUrl=${pathname}`)
    }
  }, [user, loading, router, pathname])

  useEffect(() => {
    if (!loading && user && accessToken) {
      getObsInstances(accessToken).then(setInstances).catch(() => {})
    }
  }, [loading, user, accessToken])

  if (loading || !user) return null

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const trimmedName = displayName.trim()
    const trimmedHost = host.trim()
    if (!trimmedName || !trimmedHost || !accessToken) return
    setSubmitting(true)
    setError(null)
    try {
      const instance = await createObsInstance(accessToken, {
        displayName: trimmedName,
        host: trimmedHost,
        port,
        ...(password ? { password } : {}),
      })
      setInstances((prev) => [instance, ...prev])
      setDisplayName('')
      setHost('')
      setPort(DEFAULT_PORT)
      setPortMode('select')
      setPassword('')
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorFallback'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    if (!accessToken) return
    try {
      await deleteObsInstance(accessToken, id)
      setInstances((prev) => prev.filter((inst) => inst.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorFallback'))
    }
  }

  return (
    <div className="dashboard">
      <AppHeader />

      <main className="dashboard-body">
        <h1 className="card-title">{t('title')}</h1>

        <form className="obs-form" onSubmit={handleAdd}>
          <div className="obs-form-row">
            <div className="obs-form-field obs-form-field-grow">
              <label htmlFor="obs-display-name">{t('displayName')}</label>
              <input
                id="obs-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t('displayNamePlaceholder')}
                disabled={submitting}
              />
            </div>
          </div>
          <div className="obs-form-row">
            <div className="obs-form-field obs-form-field-grow">
              <label htmlFor="obs-host">{t('host')}</label>
              <input
                id="obs-host"
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder={t('hostPlaceholder')}
                disabled={submitting}
              />
            </div>
            <div className="obs-form-field">
              <label htmlFor="obs-port">{t('port')}</label>
              {portMode === 'select' ? (
                <select
                  id="obs-port"
                  value={port}
                  onChange={(e) => {
                    const val = e.target.value
                    if (val === '__custom__') {
                      setPortMode('custom')
                      setPort(DEFAULT_PORT)
                    } else {
                      setPort(Number(val))
                    }
                  }}
                  disabled={submitting}
                >
                  {COMMON_PORTS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                  <option value="__custom__">{t('portCustom')}</option>
                </select>
              ) : (
                <input
                  id="obs-port"
                  type="number"
                  min={1}
                  max={65535}
                  value={port}
                  onChange={(e) => setPort(Number(e.target.value))}
                  onBlur={() => {
                    if (COMMON_PORTS.includes(port)) {
                      setPortMode('select')
                    }
                  }}
                  disabled={submitting}
                />
              )}
            </div>
          </div>
          <div className="obs-form-row">
            <div className="obs-form-field obs-form-field-grow">
              <label htmlFor="obs-password">{t('password')}</label>
              <input
                id="obs-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('passwordPlaceholder')}
                disabled={submitting}
              />
            </div>
          </div>
          <button
            className="btn-primary obs-form-submit"
            type="submit"
            disabled={submitting || !displayName.trim() || !host.trim()}
          >
            {submitting ? t('adding') : t('add')}
          </button>
        </form>

        {error && <p className="error-msg">{error}</p>}

        <ul className="items-list">
          {instances.length === 0 ? (
            <li className="items-empty">{t('empty')}</li>
          ) : (
            instances.map((instance) => (
              <li key={instance.id} className="item-row">
                <a href={`/obs-instances/${instance.id}`} className="obs-instance-link">
                  <span className="item-name">{instance.displayName}</span>
                  <span className="obs-instance-host">
                    {instance.host}:{instance.port}
                  </span>
                </a>
                <button className="btn-danger" onClick={() => handleDelete(instance.id)}>
                  {t('delete')}
                </button>
              </li>
            ))
          )}
        </ul>
      </main>
    </div>
  )
}
