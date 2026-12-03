import { describe, expect, it, jest } from '@jest/globals'
import { sourcesApi } from '@api/sources'
import { SOURCES_API_PATH } from '@api/constants'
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

describe('sourcesApi', () => {
  it('exposes a stable query key for the source list', () => {
    const { listSources } = sourcesApi(
      makeHttpClient({ sources: [] }).httpClient
    )

    expect(listSources.queryKey).toEqual(['sources'])
  })

  it('fetches the source list from the sources endpoint', async () => {
    const sources = [
      {
        id: 5,
        name: 'Effective Java',
        description: 'Best practices',
        tags: ['java'],
      },
    ]
    const { httpClient, get } = makeHttpClient({ sources })
    const { listSources } = sourcesApi(httpClient)

    const response = await listSources.queryFn({
      queryKey: listSources.queryKey,
    } as QueryFunctionContext)

    expect(response).toEqual({ sources })
    expect(get).toHaveBeenCalledWith(SOURCES_API_PATH)
  })
})
