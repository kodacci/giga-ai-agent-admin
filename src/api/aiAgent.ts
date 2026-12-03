import type { MutationApiMethod } from '@api/types'
import type { HttpClient } from '@api/HttpClient'
import { ASK_API_PATH, EMBEDDINGS_API_PATH } from '@api/constants'

export const ASK_MODEL_NAMES = [
  'GigaChat',
  'GigaChat-Pro',
  'GigaChat-Plus',
  'GigaChat-Max',
  'GigaChat-2',
  'GigaChat-2-Pro',
  'GigaChat-2-Plus',
  'GigaChat-2-Max',
  'GigaChat-Ultra',
] as const

export type AskModelName = (typeof ASK_MODEL_NAMES)[number]

export interface AiAgentApi {
  askModel: MutationApiMethod<AskAiModelRequest, AskAiModelResponse>
  createEmbedding: MutationApiMethod<
    CreateEmbeddingRequest,
    CreateEmbeddingResponse
  >
}

export interface AskAiModelRequest {
  model: AskModelName
  prompt: string
  context?: string[]
  useEmbeddings?: boolean
}

export interface AiModelUsage {
  promptTokens?: number
  completionTokens?: number
  precachedPromptTokens?: number
  totalTokens?: number
}

export interface AskAiModelResponse {
  messages: string[]
  usage: AiModelUsage
}

export interface CreateEmbeddingRequest {
  text: string
}

export interface CreateEmbeddingResponse {
  embedding: number[]
  usedTokens: number
}

export const aiAgentApi = (httpClient: HttpClient): AiAgentApi => ({
  askModel: {
    mutationKey: ['ask-model'],
    mutationFn: (request: AskAiModelRequest): Promise<AskAiModelResponse> =>
      httpClient.post<AskAiModelRequest, AskAiModelResponse>(
        ASK_API_PATH,
        request
      ),
  },
  createEmbedding: {
    mutationKey: ['create-embedding'],
    mutationFn: (
      request: CreateEmbeddingRequest
    ): Promise<CreateEmbeddingResponse> =>
      httpClient.post<CreateEmbeddingRequest, CreateEmbeddingResponse>(
        EMBEDDINGS_API_PATH,
        request
      ),
  },
})
