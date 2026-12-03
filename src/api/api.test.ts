import { describe, expect, it, jest } from '@jest/globals'
import { api } from '@api/api'
import type { HttpClient } from '@api/HttpClient'

const httpClient = {
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
} as unknown as HttpClient

describe('api', () => {
  it('aggregates the models api into the agent api surface', () => {
    const gigaApi = api(httpClient)

    expect(gigaApi.listModels.queryKey).toEqual(['models'])
    expect(gigaApi.listModels.queryFn).toBeInstanceOf(Function)
  })

  it('aggregates the sources and recalculation apis into the agent api surface', () => {
    const gigaApi = api(httpClient)

    expect(gigaApi.listSources.queryKey).toEqual(['sources'])
    expect(gigaApi.listSources.queryFn).toBeInstanceOf(Function)
    expect(gigaApi.enqueueRecalculation.mutationKey).toEqual([
      'recalculation-enqueue',
    ])
    expect(gigaApi.enqueueRecalculation.mutationFn).toBeInstanceOf(Function)
    expect(gigaApi.getRecalculationTask(7).queryKey).toEqual([
      'recalculation-task',
      7,
    ])
  })

  it('aggregates the ai-agent api into the agent api surface', () => {
    const gigaApi = api(httpClient)

    expect(gigaApi.askModel.mutationKey).toEqual(['ask-model'])
    expect(gigaApi.askModel.mutationFn).toBeInstanceOf(Function)
    expect(gigaApi.createEmbedding.mutationKey).toEqual(['create-embedding'])
    expect(gigaApi.createEmbedding.mutationFn).toBeInstanceOf(Function)
  })
})
