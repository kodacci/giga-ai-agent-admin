import type { QueryApiMethod } from '@api/types'
import type { HttpClient } from '@api/HttpClient'
import { SOURCES_API_PATH } from '@api/constants'

export interface SourcesApi {
  listSources: QueryApiMethod<ListSourcesResponse>
}

export interface SourceWithTagsDto {
  id?: number
  name?: string
  description?: string
  tags?: string[]
  hfsDocId?: string | null
}

export interface ListSourcesResponse {
  sources?: SourceWithTagsDto[]
}

export const sourcesApi = (httpClient: HttpClient): SourcesApi => ({
  listSources: {
    queryKey: ['sources'],
    queryFn: (): Promise<ListSourcesResponse> =>
      httpClient.get<ListSourcesResponse>(SOURCES_API_PATH),
  },
})
