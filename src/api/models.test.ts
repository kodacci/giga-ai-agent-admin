import { describe, expect, it, jest } from '@jest/globals'
import { modelsApi, toAskModelOptions } from '@api/models'
import { MODELS_API_PATH } from '@api/constants'
import type { HttpClient } from '@api/HttpClient'
import type { QueryFunctionContext } from '@tanstack/react-query'

const makeHttpClient = (
  response: unknown
): { httpClient: HttpClient; get: jest.Mock } => {
  const get = jest.fn<() => Promise<unknown>>().mockResolvedValue(response)
  return {
    get,
    httpClient: {
      get,
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
    } as unknown as HttpClient,
  }
}

describe('modelsApi', () => {
  it('exposes a stable query key for the model list', () => {
    const { listModels } = modelsApi(makeHttpClient({ models: [] }).httpClient)

    expect(listModels.queryKey).toEqual(['models'])
  })

  it('fetches the model list from the models endpoint', async () => {
    const { httpClient, get } = makeHttpClient({
      models: ['GigaChat (salutedevices)'],
    })
    const { listModels } = modelsApi(httpClient)

    const response = await listModels.queryFn({
      queryKey: listModels.queryKey,
    } as QueryFunctionContext)

    expect(response).toEqual({ models: ['GigaChat (salutedevices)'] })
    expect(get).toHaveBeenCalledWith(MODELS_API_PATH)
  })
})

const LIVE_CATALOG = [
  'GigaChat (salutedevices)',
  'GigaChat-2 (salutedevices)',
  'GigaChat-2-Max (salutedevices)',
  'GigaChat-2-Pro (salutedevices)',
  'GigaChat-Max (salutedevices)',
  'GigaChat-Max-preview (salutedevices)',
  'GigaChat-Plus (salutedevices)',
  'GigaChat-Pro (salutedevices)',
  'GigaChat-Pro-preview (salutedevices)',
  'GigaChat-preview (salutedevices)',
  'Embeddings (salutedevices)',
  'Embeddings-2 (salutedevices)',
  'EmbeddingsGigaR (salutedevices)',
  'GigaEmbeddings-3B-2025-09 (salutedevices)',
]

describe('toAskModelOptions', () => {
  it('maps the live catalog to the ask-accepted chat models', () => {
    expect(toAskModelOptions(LIVE_CATALOG)).toEqual([
      'GigaChat',
      'GigaChat-2',
      'GigaChat-2-Max',
      'GigaChat-2-Pro',
      'GigaChat-Max',
      'GigaChat-Plus',
      'GigaChat-Pro',
    ])
  })

  it('strips vendor suffixes and drops embedding and preview models', () => {
    expect(
      toAskModelOptions([
        'GigaChat-Pro (salutedevices)',
        'Embeddings (salutedevices)',
        'GigaChat-preview (salutedevices)',
      ])
    ).toEqual(['GigaChat-Pro'])
  })

  it('returns an empty list for an empty catalog', () => {
    expect(toAskModelOptions([])).toEqual([])
  })

  it('deduplicates names that collapse to the same model', () => {
    expect(toAskModelOptions(['GigaChat (a)', 'GigaChat (b)'])).toEqual([
      'GigaChat',
    ])
  })
})
