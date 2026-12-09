import type { StorageFileForCompose } from '@/features/mail-compose/types/storageFileForCompose'

export interface ParanoidAwareFileSelection {
  storage: string
  path: string
  name: string
  extendedProps?: {
    InitializationVector?: string
  } | null
}

export function mapParanoidAwareFileForComposeSend(
  file: ParanoidAwareFileSelection,
): StorageFileForCompose {
  const initializationVector = file.extendedProps?.InitializationVector

  return {
    Storage: file.storage,
    Path: file.path,
    Name: file.name,
    IsEncrypted: typeof initializationVector === 'string' && initializationVector !== '',
  }
}

export function mapParanoidAwareFilesForComposeSend(
  files: ParanoidAwareFileSelection[],
): StorageFileForCompose[] {
  return files.map(mapParanoidAwareFileForComposeSend)
}
