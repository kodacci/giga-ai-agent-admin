import { describe, expect, it, jest, afterEach } from '@jest/globals'
import { render, screen } from '@testing-library/react'
import type { RenderResult } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App as AntdApp } from 'antd'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PlaygroundPage } from './PlaygroundPage'

const jsonResponse = (status: number, body: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
  }) as Response

const renderPage = (): RenderResult => {
  ;(globalThis as unknown as { fetch: typeof fetch }).fetch = jest.fn<
    typeof fetch
  >(() =>
    Promise.resolve(jsonResponse(200, { models: ['GigaChat (salutedevices)'] }))
  )
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <AntdApp>
      <QueryClientProvider client={queryClient}>
        <PlaygroundPage />
      </QueryClientProvider>
    </AntdApp>
  )
}

afterEach(() => {
  jest.restoreAllMocks()
  delete (globalThis as { fetch?: typeof fetch }).fetch
})

describe('PlaygroundPage', () => {
  it('shows both modes with the ask form first', async () => {
    renderPage()

    expect(
      screen.getByRole('tab', { name: 'Ask the model' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('tab', { name: 'Create embedding' })
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('textbox', { name: 'Prompt' })
    ).toBeInTheDocument()
  })

  it('switches to the embedding form', async () => {
    renderPage()
    await screen.findByRole('textbox', { name: 'Prompt' })

    await userEvent.click(screen.getByRole('tab', { name: 'Create embedding' }))

    expect(
      screen.getByRole('textbox', { name: 'Text to embed' })
    ).toBeInTheDocument()
  })

  it('preserves entered input across tab switches', async () => {
    renderPage()
    await userEvent.type(
      await screen.findByRole('textbox', { name: 'Prompt' }),
      'keep me'
    )

    await userEvent.click(screen.getByRole('tab', { name: 'Create embedding' }))
    await userEvent.click(screen.getByRole('tab', { name: 'Ask the model' }))

    expect(screen.getByRole('textbox', { name: 'Prompt' })).toHaveValue(
      'keep me'
    )
  })
})
