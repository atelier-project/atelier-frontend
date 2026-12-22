import { useSyncExternalStore } from 'react'

type Preferences = { dark: boolean; paint: boolean }
const key = 'atelier-preferences-v1'
const listeners = new Set<() => void>()

function readPreferences(): Preferences {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '{}')
    return { dark: data.dark === true, paint: data.paint !== false }
  } catch {
    return { dark: false, paint: true }
  }
}

let preferences = readPreferences()
function apply() {
  document.documentElement.classList.toggle('dark', preferences.dark)
}
apply()

export function setPreference<K extends keyof Preferences>(keyName: K, value: Preferences[K]) {
  preferences = { ...preferences, [keyName]: value }
  apply()
  try { localStorage.setItem(key, JSON.stringify(preferences)) } catch { /* Use in-memory settings. */ }
  listeners.forEach(notify => notify())
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => { listeners.delete(notify) }
}

export function usePreferences() {
  return useSyncExternalStore(subscribe, () => preferences)
}
