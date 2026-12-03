import { describe, expect, it, jest } from '@jest/globals'
import { aiAgentApi, ASK_MODEL_NAMES } from '@api/aiAgent'
import { ASK_API_PATH, EMBEDDINGS_API_PATH } from '@api/constants'
import type { HttpClient } from '@api/HttpClient'
import type { MutationFunctionContext } from '@tanstack/react-query'

const makeHttpClient = (
  response: unknown
): { httpClient: HttpClient; post: jest.Mock } => {
  const post = jest.fn<() => Promise<unknown>>().mockResolvedValue(response)
  return {
    post,
    httpClient: {
      get: jest.fn(),
      post,
      put: jest.fn(),
      delete: jest.fn(),
    } as unknown as HttpClient,
  }
}

describe('aiAgentApi', () => {
  it('asks the model via POST with the request body', async () => {
    const answer = {
      messages: ['Hello!'],
      usage: {
        promptTokens: 5,
        completionTokens: 2,
        precachedPromptTokens: 0,
        totalTokens: 7,
      },
    }
    const { httpClient, post } = makeHttpClient(answer)
    const { askModel } = aiAgentApi(httpClient)

    expect(askModel.mutationKey).toEqual(['ask-model'])

    const request = {
      model: 'GigaChat' as const,
      prompt: 'Hi',
      useEmbeddings: false,
    }
    const response = await askModel.mutationFn(
      request,
      {} as MutationFunctionContext
    )

    expect(response).toEqual(answer)
    expect(post).toHaveBeenCalledWith(ASK_API_PATH, request)
  })

  it('creates an embedding via POST with the text body', async () => {
    const result = { embedding: [0.1, 0.2], usedTokens: 9 }
    const { httpClient, post } = makeHttpClient(result)
    const { createEmbedding } = aiAgentApi(httpClient)

    expect(createEmbedding.mutationKey).toEqual(['create-embedding'])

    const response = await createEmbedding.mutationFn(
      { text: 'some input text' },
      {} as MutationFunctionContext
    )

    expect(response).toEqual(result)
    expect(post).toHaveBeenCalledWith(EMBEDDINGS_API_PATH, {
      text: 'some input text',
    })
  })

  it('exposes the ask model enum from the backend contract', () => {
    expect(ASK_MODEL_NAMES).toEqual([
      'GigaChat',
      'GigaChat-Pro',
      'GigaChat-Plus',
      'GigaChat-Max',
      'GigaChat-2',
      'GigaChat-2-Pro',
      'GigaChat-2-Plus',
      'GigaChat-2-Max',
      'GigaChat-Ultra',
    ])
  })
})
