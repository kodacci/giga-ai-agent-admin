import type { QueryApiMethod } from '@api/types'
import type { HttpClient } from '@api/HttpClient'
import { MODELS_API_PATH } from '@api/constants'
import { ASK_MODEL_NAMES, type AskModelName } from '@api/aiAgent'

export interface ModelsApi {
  listModels: QueryApiMethod<GetAiModelsResponse>
}

export interface GetAiModelsResponse {
  models: string[]
}

export const modelsApi = (httpClient: HttpClient): ModelsApi => ({
  listModels: {
    queryKey: ['models'],
    queryFn: (): Promise<GetAiModelsResponse> =>
      httpClient.get<GetAiModelsResponse>(MODELS_API_PATH),
  },
})

const VENDOR_SUFFIX_PATTERN = /\s*\([^)]*\)\s*$/

export const toAskModelOptions = (catalog: string[]): AskModelName[] => {
  const stripped = catalog.map((name): string =>
    name.replace(VENDOR_SUFFIX_PATTERN, '').trim()
  )
  const accepted = stripped.filter(
    (name): name is AskModelName =>
      !name.toLowerCase().includes('embedding') &&
      (ASK_MODEL_NAMES as readonly string[]).indexOf(name) !== -1
  )
  return Array.from(new Set(accepted))
}
