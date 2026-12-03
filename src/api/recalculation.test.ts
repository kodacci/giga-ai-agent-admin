import { describe, expect, it, jest } from '@jest/globals'
import { recalculationApi } from '@api/recalculation'
import { RECALCULATION_API_PATH } from '@api/constants'
import type { HttpClient } from '@api/HttpClient'
import type {
  MutationFunctionContext,
  QueryFunctionContext,
} from '@tanstack/react-query'

const makeHttpClient = (
  response: unknown
): { httpClient: HttpClient; get: jest.Mock; post: jest.Mock } => {
  const get = jest.fn<() => Promise<unknown>>().mockResolvedValue(response)
  const post = jest.fn<() => Promise<unknown>>().mockResolvedValue(response)
  return {
    get,
    post,
    httpClient: {
      get,
      post,
      put: jest.fn(),
      delete: jest.fn(),
    } as unknown as HttpClient,
  }
}

describe('recalculationApi', () => {
  it('enqueues recalculation for a source via POST', async () => {
    const { httpClient, post } = makeHttpClient({ taskId: 42 })
    const { enqueueRecalculation } = recalculationApi(httpClient)

    const response = await enqueueRecalculation.mutationFn(
      { sourceId: 5 },
      {} as MutationFunctionContext
    )

    expect(response).toEqual({ taskId: 42 })
    expect(post).toHaveBeenCalledWith(`${RECALCULATION_API_PATH}/enqueue`, {
      sourceId: 5,
    })
  })

  it('builds a per-task query descriptor and fetches the task', async () => {
    const task = { taskId: 42, status: 'STARTED', progress: 0.25 }
    const { httpClient, get } = makeHttpClient(task)
    const { getRecalculationTask } = recalculationApi(httpClient)

    const descriptor = getRecalculationTask(42)
    expect(descriptor.queryKey).toEqual(['recalculation-task', 42])

    const response = await descriptor.queryFn({
      queryKey: descriptor.queryKey,
    } as QueryFunctionContext)

    expect(response).toEqual(task)
    expect(get).toHaveBeenCalledWith(`${RECALCULATION_API_PATH}/task/42`)
  })

  it('produces distinct query keys for different task ids', () => {
    const { getRecalculationTask } = recalculationApi(
      makeHttpClient({}).httpClient
    )

    expect(getRecalculationTask(1).queryKey).toEqual(['recalculation-task', 1])
    expect(getRecalculationTask(2).queryKey).toEqual(['recalculation-task', 2])
  })
})
