import {
  useMutation,
  type UseMutationOptions,
  type UseMutationResult,
} from '@tanstack/react-query'
import type { HttpClientError } from '@api/HttpClient'
import { useOnApiError } from '@hooks/useOnApiError'
import { useEffect } from 'react'

export type UseApiMutationOptions<T, R> = UseMutationOptions<
  R,
  HttpClientError,
  T
>
export type UseApiMutationResult<T, R> = UseMutationResult<
  R,
  HttpClientError,
  T
>

export const useApiMutation = <T, R>(
  options: UseApiMutationOptions<T, R>
): UseApiMutationResult<T, R> => {
  const onError = useOnApiError()
  const result = useMutation<R, HttpClientError, T>(options)

  useEffect(() => {
    if (result.error) {
      onError(result.error)
    }
  }, [result.error, onError])

  return result
}
