import { getBoolSetting, getNumberSetting } from '@/commons/utils/settings'

import { isParanoidEncryptionModuleEnabled } from './isParanoidEncryptionEnabled'

export function isHttpsEnabled(): boolean {
  if (typeof window === 'undefined') {
    return false
  }

  // Prefer secure context (HTTPS, or localhost HTTP) — matches where SubtleCrypto works.
  // Legacy checked `protocol === 'https:'` only; that blocks local Vite on http://localhost.
  return window.isSecureContext === true
}

export function isParanoidCryptoSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.Blob !== 'undefined' &&
    typeof window.URL !== 'undefined' &&
    typeof window.URL.createObjectURL === 'function' &&
    Boolean(window.crypto?.subtle)
  )
}

export function isParanoidEncryptionEnabled(): boolean {
  return (
    isParanoidEncryptionModuleEnabled() &&
    getBoolSetting('CoreParanoidEncryptionWebclientPlugin.EnableModule', false) &&
    isParanoidCryptoSupported()
  )
}

export function isParanoidEncryptionActive(): boolean {
  return isParanoidEncryptionEnabled() && isHttpsEnabled()
}

export function isEncryptInPersonalStorageEnabled(): boolean {
  return getBoolSetting('CoreParanoidEncryptionWebclientPlugin.EnableInPersonalStorage', false)
}

export function getParanoidChunkSizeBytes(): number {
  const chunkSizeMb = getNumberSetting('CoreParanoidEncryptionWebclientPlugin.ChunkSizeMb', 5)

  return chunkSizeMb * 1024 * 1024
}

export function isMultiChunkUploadAllowed(): boolean {
  return getBoolSetting('CoreParanoidEncryptionWebclientPlugin.AllowMultiChunkUpload', true)
}

export function shouldAlwaysEncryptUpload(storageType: string): boolean {
  return isParanoidEncryptionActive() && storageType === 'encrypted'
}

export function shouldAskEncryptionOnUpload(storageType: string): boolean {
  return (
    isParanoidEncryptionActive() &&
    storageType === 'personal' &&
    isEncryptInPersonalStorageEnabled()
  )
}

export function shouldOfferParanoidUpload(storageType: string): boolean {
  return shouldAlwaysEncryptUpload(storageType) || shouldAskEncryptionOnUpload(storageType)
}

export function isDontRemindMeEnabled(): boolean {
  return getBoolSetting('CoreParanoidEncryptionWebclientPlugin.DontRemindMe', false)
}
