import type { HttpClient } from '@api/HttpClient'
import { type ModelsApi, modelsApi } from '@api/models'
import { type SourcesApi, sourcesApi } from '@api/sources'
import { type RecalculationApi, recalculationApi } from '@api/recalculation'

export type GigaAiAgentApi = ModelsApi & SourcesApi & RecalculationApi

export const api = (httpClient: HttpClient): GigaAiAgentApi => ({
  ...modelsApi(httpClient),
  ...sourcesApi(httpClient),
  ...recalculationApi(httpClient),
})
