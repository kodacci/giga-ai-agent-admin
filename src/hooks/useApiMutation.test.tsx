import type { FC, PropsWithChildren, ReactNode } from 'react'
import { describe, expect, it } from '@jest/globals'
import { renderHook, screen, waitFor } from '@testing-library/react'
import { App as AntdApp } from 'antd'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useApiMutation } from '@hooks/useApiMutation'
import type { UseApiMutationOptions } from '@hooks/useApiMutation'
import type { HttpClientError } from '@api/HttpClient'

const httpError = (message: string): HttpClientError => ({
  name: 'HttpClientError',
  message,
  isProblemDetail: false,
})

const createWrapper = (): FC<PropsWithChildren> => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  const Wrapper = ({ children }: PropsWithChildren): ReactNode => (
    <AntdApp>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </AntdApp>
  )

  return Wrapper
}

describe('useApiMutation', () => {
  it('passes the mutation result through to react-query', async () => {
    const { result } = renderHook(
      () =>
        useApiMutation<number, string>({
          mutationKey: ['probe'],
          mutationFn: (n: number): Promise<string> =>
            Promise.resolve(`task-${n}`),
        }),
      { wrapper: createWrapper() }
    )

    result.current.mutate(42)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBe('task-42')
  })

  it('exposes a pending state while the mutation is in flight', async () => {
    let resolveMutation: (value: string) => void = () => {}
    const { result } = renderHook(
      () =>
        useApiMutation<number, string>({
          mutationKey: ['probe'],
          mutationFn: (): Promise<string> =>
            new Promise<string>((resolve): void => {
              resolveMutation = resolve
            }),
        }),
      { wrapper: createWrapper() }
    )

    result.current.mutate(1)

    await waitFor(() => expect(result.current.isPending).toBe(true))

    resolveMutation('done')

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })

  it('surfaces mutation errors in a notification', async () => {
    const options: UseApiMutationOptions<number, string> = {
      mutationKey: ['probe'],
      mutationFn: (): Promise<string> =>
        Promise.reject(httpError('Http request failed: boom')),
    }

    const { result } = renderHook(
      () => useApiMutation<number, string>(options),
      {
        wrapper: createWrapper(),
      }
    )

    result.current.mutate(1)

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(await screen.findByText('Server Error')).toBeInTheDocument()
    expect(screen.getByText('Http request failed: boom')).toBeInTheDocument()
  })
})
