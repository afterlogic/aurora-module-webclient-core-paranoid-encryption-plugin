import { getNumberSetting } from '@/commons/utils/settings'
import { getUserPublicId } from '@/commons/utils/user'

import { arrayToHexString, hexStringToArray } from './hex'

interface StoredKeyData {
  keyname: string
  keydata: string
}

type PasswordPrompt = () => Promise<string>

function getStorageName(): string {
  const userId = getNumberSetting('User.Id', 0)

  return `aurora_paranoid_user_${userId}_encrypted-crypto-key`
}

function readStoredKey(): StoredKeyData | null {
  const raw = localStorage.getItem(getStorageName())

  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw) as StoredKeyData
  } catch {
    return null
  }
}

function writeStoredKey(data: StoredKeyData): void {
  localStorage.setItem(getStorageName(), JSON.stringify(data))
}

function clearStoredKey(): void {
  localStorage.removeItem(getStorageName())
}

function convertStringToArrayBuffer(value: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value)
  }

  const utf8 = unescape(encodeURIComponent(value))
  const result = new Uint8Array(utf8.length)

  for (let index = 0; index < utf8.length; index++) {
    result[index] = utf8.charCodeAt(index)
  }

  return result
}

async function deriveKeyFromPassword(password: string): Promise<CryptoKey> {
  const passwordKey = await crypto.subtle.importKey(
    'raw',
    convertStringToArrayBuffer(password) as BufferSource,
    { name: 'PBKDF2' },
    false,
    ['deriveKey'],
  )

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: new Uint8Array(16),
      iterations: 100000,
      hash: 'SHA-256',
    },
    passwordKey,
    { name: 'AES-CBC', length: 256 },
    true,
    ['encrypt', 'decrypt'],
  )
}

async function encryptKeyData(keyData: string, password: string): Promise<string> {
  const bytes = hexStringToArray(keyData)

  if (bytes.length === 0) {
    throw new Error('Invalid key data')
  }

  const derivedKey = await deriveKeyFromPassword(password)
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-CBC', iv: new Uint8Array(16) },
    derivedKey,
    new Uint8Array(bytes),
  )

  return arrayToHexString(new Uint8Array(encrypted))
}

async function decryptKeyData(encryptedKeyData: string, password: string): Promise<Uint8Array> {
  const derivedKey = await deriveKeyFromPassword(password)
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-CBC', iv: new Uint8Array(16) },
    derivedKey,
    new Uint8Array(hexStringToArray(encryptedKeyData)),
  )

  return new Uint8Array(decrypted)
}

async function exportRawKey(key: CryptoKey): Promise<string> {
  const exported = await crypto.subtle.exportKey('raw', key)

  return arrayToHexString(new Uint8Array(exported))
}

export const jscryptoKey = {
  loadKeyName(): string {
    return readStoredKey()?.keyname ?? ''
  },

  isKeyInStorage(): boolean {
    return readStoredKey()?.keydata !== undefined && readStoredKey()?.keydata !== ''
  },

  async isPrivatePgpKeyAvailable(): Promise<boolean> {
    // Reference (legacy) OpenPgp.js::isPrivateKeyAvailable scopes the check
    // to the current user's email (findKeysByEmails([userEmail], false)),
    // not "any private key in storage" — a leftover key for a different
    // identity shouldn't count.
    const { openPgpStorage } = await import('@/commons/utils/storages/storages')
    const keys = await openPgpStorage.getLocalKeys()
    const userEmail = getUserPublicId()

    return keys.some((key) => !key.isPublic() && key.email === userEmail)
  },

  async generateAndStoreKey(keyName: string, promptPassword: PasswordPrompt): Promise<void> {
    const key = await crypto.subtle.generateKey(
      { name: 'AES-CBC', length: 256 },
      true,
      ['encrypt', 'decrypt'],
    )
    const keyData = await exportRawKey(key)
    const password = await promptPassword()
    const encrypted = await encryptKeyData(keyData, password)

    writeStoredKey({ keyname: keyName, keydata: encrypted })
  },

  async importKeyFromString(
    keyName: string,
    keyData: string,
    promptPassword: PasswordPrompt,
  ): Promise<void> {
    const password = await promptPassword()
    const encrypted = await encryptKeyData(keyData, password)

    writeStoredKey({ keyname: keyName, keydata: encrypted })
  },

  async importKeyFromFile(file: File, promptPassword: PasswordPrompt): Promise<void> {
    const contents = await file.text()
    const keyName = file.name.replace(/\.[^.]+$/, '')

    await this.importKeyFromString(keyName, contents.trim(), promptPassword)
  },

  async exportKey(promptPassword: PasswordPrompt): Promise<void> {
    const stored = readStoredKey()

    if (!stored?.keydata) {
      throw new Error('Key not found')
    }

    const password = await promptPassword()
    const decrypted = await decryptKeyData(stored.keydata, password)
    const blob = new Blob([arrayToHexString(decrypted)], { type: 'text/plain' })
    const downloadUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = downloadUrl
    link.download = stored.keyname
    link.click()
    URL.revokeObjectURL(downloadUrl)
  },

  deleteKey(): void {
    clearStoredKey()
  },

  async generateAesKey(): Promise<CryptoKey> {
    return crypto.subtle.generateKey({ name: 'AES-CBC', length: 256 }, true, ['encrypt', 'decrypt'])
  },

  async convertKeyToString(key: CryptoKey): Promise<string> {
    const exported = await crypto.subtle.exportKey('raw', key)

    return arrayToHexString(new Uint8Array(exported))
  },

  async getKeyFromString(keyData: string): Promise<CryptoKey | null> {
    const bytes = hexStringToArray(keyData)

    if (bytes.length === 0) {
      return null
    }

    return crypto.subtle.importKey(
      'raw',
      new Uint8Array(bytes) as BufferSource,
      { name: 'AES-CBC' },
      true,
      ['encrypt', 'decrypt'],
    )
  },

  async getStoredAesKey(promptPassword: PasswordPrompt): Promise<CryptoKey | null> {
    const stored = readStoredKey()

    if (!stored?.keydata) {
      return null
    }

    try {
      const password = await promptPassword()
      const decrypted = await decryptKeyData(stored.keydata, password)

      return crypto.subtle.importKey('raw', decrypted as BufferSource, { name: 'AES-CBC' }, true, [
        'encrypt',
        'decrypt',
      ])
    } catch {
      return null
    }
  },
}
