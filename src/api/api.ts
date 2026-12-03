import type { HttpClient } from '@api/HttpClient'
import { type ModelsApi, modelsApi } from '@api/models'
import { type SourcesApi, sourcesApi } from '@api/sources'
import { type RecalculationApi, recalculationApi } from '@api/recalculation'
import { type AiAgentApi, aiAgentApi } from '@api/aiAgent'

export type GigaAiAgentApi = ModelsApi &
  SourcesApi &
  RecalculationApi &
  AiAgentApi

export const api = (httpClient: HttpClient): GigaAiAgentApi => ({
  ...modelsApi(httpClient),
  ...sourcesApi(httpClient),
  ...recalculationApi(httpClient),
  ...aiAgentApi(httpClient),
})
