import { shallowRef } from 'vue'

type Preferences = { dark: boolean; paint: boolean }
const key = 'atelier-preferences-v1'

function readPreferences(): Preferences {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '{}')
    return { dark: data.dark === true, paint: data.paint !== false }
  } catch {
    return { dark: false, paint: true }
  }
}

const preferences = shallowRef(readPreferences())
function apply() {
  document.documentElement.classList.toggle('dark', preferences.value.dark)
}
apply()

export function setPreference<K extends keyof Preferences>(keyName: K, value: Preferences[K]) {
  preferences.value = { ...preferences.value, [keyName]: value }
  apply()
  try { localStorage.setItem(key, JSON.stringify(preferences.value)) } catch { /* Use in-memory settings. */ }
}

export function usePreferences() {
  return preferences.value
}
