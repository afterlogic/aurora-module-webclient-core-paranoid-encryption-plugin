import { useMutation } from '@tanstack/vue-query'

import { postParanoidEncryptionMethod } from '../utils/paranoidEncryptionApi'

export interface UpdateParanoidEncryptionSettingsParameters extends Record<string, unknown> {
  EnableModule: boolean
  EnableInPersonalStorage: boolean
}

export function useUpdateParanoidEncryptionSettingsMutation() {
  return useMutation({
    mutationFn: async (parameters: UpdateParanoidEncryptionSettingsParameters) => {
      return postParanoidEncryptionMethod('UpdateSettings', parameters)
    },
  })
}
