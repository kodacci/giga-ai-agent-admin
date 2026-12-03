import type { MutationApiMethod, QueryApiMethod } from '@api/types'
import type { HttpClient } from '@api/HttpClient'
import { RECALCULATION_API_PATH } from '@api/constants'

export interface RecalculationApi {
  enqueueRecalculation: MutationApiMethod<
    RecalculateRequest,
    RecalculateResponse
  >
  getRecalculationTask: (
    taskId: number
  ) => QueryApiMethod<GetRecalculationTaskResponse>
}

export interface RecalculateRequest {
  sourceId: number
}

export interface RecalculateResponse {
  taskId: number
}

export type RecalculationTaskStatus = 'STARTED' | 'SUCCESS' | 'ERROR'

export interface GetRecalculationTaskResponse {
  taskId: number
  status: RecalculationTaskStatus
  progress: number
}

export const recalculationApi = (httpClient: HttpClient): RecalculationApi => ({
  enqueueRecalculation: {
    mutationKey: ['recalculation-enqueue'],
    mutationFn: (request: RecalculateRequest): Promise<RecalculateResponse> =>
      httpClient.post<RecalculateRequest, RecalculateResponse>(
        `${RECALCULATION_API_PATH}/enqueue`,
        request
      ),
  },
  getRecalculationTask: (
    taskId: number
  ): QueryApiMethod<GetRecalculationTaskResponse> => ({
    queryKey: ['recalculation-task', taskId],
    queryFn: (): Promise<GetRecalculationTaskResponse> =>
      httpClient.get<GetRecalculationTaskResponse>(
        `${RECALCULATION_API_PATH}/task/${taskId}`
      ),
  }),
})
