import { getUserPublicId } from '@/commons/utils/user'
import { useOpenPgp } from '@/features/openpgp/composables/useOpenPgp'

import { arrayToHexString, hexStringToArray } from './hex'
import { jscryptoKey } from './jscryptoKey'
import {
  getParanoidChunkSizeBytes,
  isDontRemindMeEnabled,
  isMultiChunkUploadAllowed,
  isParanoidEncryptionActive,
} from './paranoidSettings'

type PasswordPrompt = () => Promise<string>

export interface ParanoidDecryptContext {
  downloadUrl: string
  fileName: string
  fileSize: number
  initializationVector: string
  paranoidKey: string
  temporaryKeyData?: string
  promptPassword?: PasswordPrompt
}

export interface ParanoidDecryptionPrompts {
  promptDecryptPassword: () => Promise<string>
  promptTemporaryKey: () => Promise<string>
  confirmOutdatedEncryption: (fileName: string) => Promise<boolean>
}

function stripDownloadQuery(url: string): string {
  const queryIndex = url.indexOf('&')

  return queryIndex > 0 ? url.slice(0, queryIndex) : url
}

function createChunkDownloadUrl(downloadUrl: string, chunkIndex: number, chunkSize: number): string {
  const baseUrl = stripDownloadQuery(downloadUrl)
  const cacheBuster = Math.floor(Date.now() / 1000)

  return `${baseUrl}/download/${chunkIndex}/${chunkSize}&${cacheBuster}`
}

async function encryptParanoidKey(
  keyData: string,
  cachedPassphrase?: string,
): Promise<{ encryptedKey: string; passphrase?: string } | null> {
  const { encryptSign } = useOpenPgp()
  const fromEmail = getUserPublicId()
  const result = await encryptSign({
    encrypt: true,
    sign: true,
    data: keyData,
    fromEmail,
    principalEmails: [fromEmail],
    passphrase: cachedPassphrase ?? null,
  })

  if (result.userCanceled || typeof result.result !== 'string' || result.result === '') {
    return null
  }

  return {
    encryptedKey: result.result,
    passphrase: result.passphrase,
  }
}

async function decryptParanoidKey(
  encryptedKey: string,
  cachedPassphrase?: string,
): Promise<{ keyData: string; passphrase?: string } | null> {
  const { getEncryptionKeyFromArmoredMessage, decryptAndVerifyMessage } = useOpenPgp()
  const encryptionKey = await getEncryptionKeyFromArmoredMessage(encryptedKey)

  if (!encryptionKey) {
    return null
  }

  const result = await decryptAndVerifyMessage({
    data: encryptedKey,
    encryptionKey,
    fromEmail: getUserPublicId(),
    passphrase: cachedPassphrase ?? null,
  })

  if (result.userCanceled || typeof result.result !== 'string' || result.result === '') {
    return null
  }

  return {
    keyData: result.result,
    passphrase: result.passphrase,
  }
}

async function resolveAesKey(
  context: Pick<ParanoidDecryptContext, 'paranoidKey' | 'temporaryKeyData' | 'promptPassword'>,
  cachedPassphrase?: string,
): Promise<{ key: CryptoKey; passphrase?: string } | null> {
  if (context.temporaryKeyData) {
    const key = await jscryptoKey.getKeyFromString(context.temporaryKeyData)

    if (!key) {
      return null
    }

    return { key }
  }

  if (context.paranoidKey !== '') {
    const decrypted = await decryptParanoidKey(context.paranoidKey, cachedPassphrase)

    if (!decrypted) {
      return null
    }

    const key = await jscryptoKey.getKeyFromString(decrypted.keyData)

    if (!key) {
      return null
    }

    return { key, passphrase: decrypted.passphrase }
  }

  if (!context.promptPassword) {
    return null
  }

  const key = await jscryptoKey.getStoredAesKey(context.promptPassword)

  if (!key) {
    return null
  }

  return { key }
}

async function decryptChunk(
  encryptedBuffer: ArrayBuffer,
  key: CryptoKey,
  iv: Uint8Array,
  isLastChunk: boolean,
): Promise<{ decrypted: Uint8Array; nextIv: Uint8Array }> {
  const encryptedBytes = new Uint8Array(encryptedBuffer)

  if (!isLastChunk) {
    const paddingSource = new Uint8Array(16).fill(16)
    const paddingIv = encryptedBytes.slice(encryptedBytes.length - 16)
    const rawKey = await crypto.subtle.exportKey('raw', key)
    const paddingKey = await crypto.subtle.importKey('raw', rawKey, { name: 'AES-CBC' }, false, [
      'encrypt',
    ])
    const generatedPadding = await crypto.subtle.encrypt(
      { name: 'AES-CBC', iv: paddingIv as BufferSource },
      paddingKey,
      paddingSource as BufferSource,
    )
    const dataWithPadding = new Uint8Array(encryptedBytes.length + 16)

    dataWithPadding.set(encryptedBytes, 0)
    dataWithPadding.set(new Uint8Array(generatedPadding).slice(0, 16), encryptedBytes.length)

    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-CBC', iv: iv as BufferSource },
      key,
      dataWithPadding as BufferSource,
    )

    return {
      decrypted: new Uint8Array(decrypted),
      nextIv: encryptedBytes.slice(encryptedBytes.length - 16),
    }
  }

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-CBC', iv: iv as BufferSource },
    key,
    encryptedBuffer,
  )

  return {
    decrypted: new Uint8Array(decrypted),
    nextIv: encryptedBytes.slice(encryptedBytes.length - 16),
  }
}

async function encryptChunk(
  chunk: ArrayBuffer,
  key: CryptoKey,
  iv: Uint8Array,
  isLastChunk: boolean,
): Promise<{ encrypted: ArrayBuffer; nextIv: Uint8Array }> {
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-CBC', iv: iv as BufferSource },
    key,
    chunk,
  )
  const encryptedBytes = new Uint8Array(encrypted)
  const trimmed =
    !isLastChunk && encryptedBytes.length > 16
      ? encryptedBytes.slice(0, encryptedBytes.length - 16)
      : encryptedBytes

  return {
    encrypted: trimmed.buffer.slice(trimmed.byteOffset, trimmed.byteOffset + trimmed.byteLength),
    nextIv: encryptedBytes.slice(encryptedBytes.length - 16),
  }
}

function fetchChunk(url: string, signal?: AbortSignal): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()

    request.open('GET', url, true)
    request.responseType = 'arraybuffer'

    request.onload = () => {
      if (request.status === 200 && request.response) {
        resolve(request.response as ArrayBuffer)
        return
      }

      reject(new Error('Chunk download failed'))
    }

    request.onerror = () => {
      reject(new Error('Chunk download failed'))
    }

    request.onabort = () => {
      reject(new DOMException('Download aborted', 'AbortError'))
    }

    if (signal) {
      if (signal.aborted) {
        request.abort()
        return
      }

      signal.addEventListener('abort', () => {
        request.abort()
      })
    }

    request.send()
  })
}

export function isEncryptedImageExtension(extension: string): boolean {
  return /\.(png|jpe?g|gif)$/i.test(extension)
}

export function canDecryptEncryptedFile(options: {
  isSecure: boolean
  sharedWithMe: boolean
  ownerName: string
}): boolean {
  if (!isParanoidEncryptionActive() || !options.isSecure) {
    return false
  }

  const currentUser = getUserPublicId()

  return options.ownerName === currentUser || options.sharedWithMe
}

export async function buildParanoidDecryptContext(
  context: Omit<ParanoidDecryptContext, 'temporaryKeyData' | 'promptPassword'>,
  prompts: ParanoidDecryptionPrompts,
): Promise<ParanoidDecryptContext | null> {
  if (context.paranoidKey === '') {
    if (!isDontRemindMeEnabled()) {
      const shouldContinue = await prompts.confirmOutdatedEncryption(context.fileName)

      if (!shouldContinue) {
        return null
      }
    }

    if (!jscryptoKey.isKeyInStorage()) {
      try {
        const temporaryKeyData = await prompts.promptTemporaryKey()

        return {
          ...context,
          temporaryKeyData,
        }
      } catch {
        return null
      }
    }

    return {
      ...context,
      promptPassword: prompts.promptDecryptPassword,
    }
  }

  return context
}

function downloadBlob(blob: Blob, fileName: string): void {
  const downloadUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = downloadUrl
  link.download = fileName
  link.click()
  URL.revokeObjectURL(downloadUrl)
}

export async function downloadEncryptedFile(
  context: Omit<ParanoidDecryptContext, 'temporaryKeyData' | 'promptPassword'>,
  prompts: ParanoidDecryptionPrompts,
): Promise<boolean> {
  const decryptContext = await buildParanoidDecryptContext(context, prompts)

  if (!decryptContext) {
    return false
  }

  const blob = await decryptEncryptedFileToBlob(decryptContext)

  if (!blob) {
    return false
  }

  downloadBlob(blob, context.fileName)

  return true
}

export async function decryptEncryptedFileToBlob(
  context: ParanoidDecryptContext,
  options?: {
    signal?: AbortSignal
    onProgress?: (loadedBytes: number, totalBytes: number) => void
    cachedPassphrase?: string
  },
): Promise<Blob | null> {
  const chunkSize = getParanoidChunkSizeBytes()
  const resolvedKey = await resolveAesKey(context, options?.cachedPassphrase)

  if (!resolvedKey) {
    return null
  }

  const chunkCount = Math.ceil(context.fileSize / chunkSize)
  const chunks: Uint8Array[] = []
  let iv = new Uint8Array(hexStringToArray(context.initializationVector))
  let loadedBytes = 0

  for (let chunkIndex = 0; chunkIndex < chunkCount; chunkIndex += 1) {
    if (options?.signal?.aborted) {
      throw new DOMException('Download aborted', 'AbortError')
    }

    const chunkUrl = createChunkDownloadUrl(context.downloadUrl, chunkIndex, chunkSize)
    const encryptedChunk = await fetchChunk(chunkUrl, options?.signal)
    const isLastChunk = chunkIndex === chunkCount - 1
    const decrypted = await decryptChunk(encryptedChunk, resolvedKey.key, iv, isLastChunk)

    chunks.push(decrypted.decrypted)
    iv = new Uint8Array(decrypted.nextIv)
    loadedBytes = Math.min(context.fileSize, loadedBytes + chunkSize)
    options?.onProgress?.(loadedBytes, context.fileSize)
  }

  return new Blob(chunks as BlobPart[], { type: 'application/octet-stream' })
}

export async function viewEncryptedImage(
  context: Omit<ParanoidDecryptContext, 'temporaryKeyData' | 'promptPassword'>,
  options?: {
    cachedPassphrase?: string
    prompts?: ParanoidDecryptionPrompts
  },
): Promise<string | null> {
  const decryptContext = options?.prompts
    ? await buildParanoidDecryptContext(context, options.prompts)
    : context

  if (!decryptContext) {
    return null
  }

  const blob = await decryptEncryptedFileToBlob(decryptContext, {
    cachedPassphrase: options?.cachedPassphrase,
  })

  if (!blob) {
    return null
  }

  return URL.createObjectURL(blob)
}

export interface EncryptedUploadState {
  file: File
  fileName: string
  chunkSize: number
  chunkCount: number
  currentChunk: number
  iv: Uint8Array
  key: CryptoKey
  extendedProps: Record<string, unknown>
}

export async function createEncryptedUploadState(file: File): Promise<EncryptedUploadState | null> {
  const aesKey = await jscryptoKey.generateAesKey()
  const keyData = await jscryptoKey.convertKeyToString(aesKey)
  const encryptedKeyResult = await encryptParanoidKey(keyData)

  if (!encryptedKeyResult) {
    return null
  }

  const chunkSize = getParanoidChunkSizeBytes()
  const chunkCount = Math.ceil(file.size / chunkSize)
  const iv = crypto.getRandomValues(new Uint8Array(16))

  return {
    file,
    fileName: file.name,
    chunkSize,
    chunkCount,
    currentChunk: 0,
    iv,
    key: aesKey,
    extendedProps: {
      InitializationVector: arrayToHexString(iv),
      ParanoidKey: encryptedKeyResult.encryptedKey,
    },
  }
}

export async function readEncryptedUploadChunk(
  state: EncryptedUploadState,
): Promise<{ blob: Blob; parameters: Record<string, unknown>; progressOffset: number } | null> {
  const start = state.chunkSize * state.currentChunk
  const end =
    state.currentChunk < state.chunkCount - 1
      ? state.chunkSize * (state.currentChunk + 1)
      : state.file.size
  const sourceChunk = state.file.slice(start, end)
  const chunkBuffer = await sourceChunk.arrayBuffer()
  const isLastChunk = state.currentChunk === state.chunkCount - 1
  const encrypted = await encryptChunk(chunkBuffer, state.key, state.iv, isLastChunk)

  state.iv = encrypted.nextIv
  state.currentChunk += 1

  const extendedProps: Record<string, unknown> = {
    InitializationVector: state.extendedProps.InitializationVector,
    ParanoidKey: state.extendedProps.ParanoidKey,
  }

  if (state.currentChunk === 1) {
    extendedProps.FirstChunk = true
  }

  if (state.currentChunk < state.chunkCount) {
    extendedProps.Loading = true
  }

  return {
    blob: new Blob([encrypted.encrypted], { type: 'text/plain' }),
    parameters: {
      RangeType: 1,
      Overwrite: true,
      ExtendedProps: extendedProps,
    },
    progressOffset: start,
  }
}

export function validateEncryptedUploadFileSize(file: File): boolean {
  const chunkSize = getParanoidChunkSizeBytes()

  return isMultiChunkUploadAllowed() || file.size <= chunkSize
}
