/*
 * Copyright 2025 ECNU-minus
 *
 * ----------------------------------------------------------------
 * Added by cyj-hashtag on 2026-12-09
 * Changes:
 * - feat: 夜间模式，支持跟随系统 / 浅色 / 深色三种设置
 * ----------------------------------------------------------------
 */

import { useCallback, useEffect, useState } from 'react'

// The same key and attribute are used by the inline script in index.html,
// which applies the theme before the page is rendered to avoid a flash of
// the light theme.
export const THEME_STORAGE_KEY = 'theme'
export const THEME_OPTIONS = ['auto', 'light', 'dark']

const DARK_QUERY = '(prefers-color-scheme: dark)'

function readPreference() {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY)
    return THEME_OPTIONS.includes(value) ? value : 'auto'
  } catch (e) {
    return 'auto'
  }
}

function systemPrefersDark() {
  return Boolean(window.matchMedia && window.matchMedia(DARK_QUERY).matches)
}

function applyTheme(theme) {
  const root = document.documentElement
  root.setAttribute('data-theme', theme)
  root.style.colorScheme = theme
}

export function useTheme() {
  const [preference, setPreferenceState] = useState(readPreference)
  const [systemDark, setSystemDark] = useState(systemPrefersDark)

  // Follow the system setting
  useEffect(() => {
    if (!window.matchMedia) return undefined
    const media = window.matchMedia(DARK_QUERY)
    const onChange = (e) => setSystemDark(e.matches)
    if (media.addEventListener) {
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    }
    media.addListener(onChange)
    return () => media.removeListener(onChange)
  }, [])

  // Keep other tabs in sync
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === THEME_STORAGE_KEY) setPreferenceState(readPreference())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const theme =
    preference === 'auto' ? (systemDark ? 'dark' : 'light') : preference

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  const setPreference = useCallback((value) => {
    setPreferenceState(value)
    try {
      if (value === 'auto') {
        window.localStorage.removeItem(THEME_STORAGE_KEY)
      } else {
        window.localStorage.setItem(THEME_STORAGE_KEY, value)
      }
    } catch (e) {}
  }, [])

  return { preference, setPreference, theme }
}
