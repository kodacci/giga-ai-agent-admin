import { describe, expect, it, jest, afterEach } from '@jest/globals'
import { fireEvent, render, screen } from '@testing-library/react'
import type { RenderResult } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App as AntdApp } from 'antd'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { EmbeddingPanel } from './EmbeddingPanel'

const jsonResponse = (status: number, body: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
  }) as Response

const setFetch = (mock: typeof fetch): void => {
  ;(globalThis as unknown as { fetch: typeof fetch }).fetch = mock
}

const renderPanel = (): RenderResult => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return render(
    <AntdApp>
      <QueryClientProvider client={queryClient}>
        <EmbeddingPanel />
      </QueryClientProvider>
    </AntdApp>
  )
}

const VALID_TEXT = 'The quick brown fox jumps over the lazy dog'
const VECTOR = Array.from({ length: 1024 }, (_, index): number => index * 0.5)
const RESULT = { embedding: VECTOR, usedTokens: 12 }

const stubResult = (result: unknown = RESULT): jest.Mock<typeof fetch> => {
  const mock = jest.fn<typeof fetch>(() =>
    Promise.resolve(jsonResponse(200, result))
  )
  setFetch(mock)
  return mock
}

const fillText = (text: string = VALID_TEXT): void => {
  fireEvent.change(screen.getByRole('textbox', { name: 'Text to embed' }), {
    target: { value: text },
  })
}

const mockClipboard = (): jest.Mock<(text: string) => Promise<void>> => {
  const writeText = jest
    .fn<(text: string) => Promise<void>>()
    .mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  })
  return writeText
}

afterEach(() => {
  jest.restoreAllMocks()
  delete (globalThis as { fetch?: typeof fetch }).fetch
  delete (navigator as unknown as { clipboard?: unknown }).clipboard
})

describe('EmbeddingPanel', () => {
  it('shows the character count and gates submission below 20 characters', async () => {
    renderPanel()

    const submit = screen.getByRole('button', { name: 'Create embedding' })
    expect(submit).toBeDisabled()

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Text to embed' }),
      'short'
    )

    expect(screen.getByText('5 / 1200')).toBeInTheDocument()
    expect(submit).toBeDisabled()

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Text to embed' }),
      ' text that is long enough'
    )

    expect(submit).toBeEnabled()
  })

  it('does not allow input beyond 1200 characters', async () => {
    renderPanel()

    const textarea = screen.getByRole('textbox', { name: 'Text to embed' })
    fillText('x'.repeat(1190))
    await userEvent.type(textarea, 'y'.repeat(30), { delay: null })

    expect(textarea).toHaveValue('x'.repeat(1190) + 'y'.repeat(10))
    expect(screen.getByText('1200 / 1200')).toBeInTheDocument()
  })

  it('sends exactly the text and renders dimensions, tokens and a preview', async () => {
    const mock = stubResult()

    renderPanel()
    fillText()
    await userEvent.click(
      screen.getByRole('button', { name: 'Create embedding' })
    )

    expect(await screen.findByTestId('embedding-card')).toBeInTheDocument()
    expect(screen.getByText('Dimensions: 1024')).toBeInTheDocument()
    expect(screen.getByText('Used tokens: 12')).toBeInTheDocument()
    expect(screen.getByTestId('embedding-preview')).toHaveTextContent(
      '0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5'
    )
    expect(screen.queryByText(/511\.5/)).toBeNull()

    expect(mock).toHaveBeenCalledWith(
      '/api/v1/ai-agent/embeddings',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ text: VALID_TEXT }),
      })
    )
  })

  it('copies the full vector JSON to the clipboard with a success notification', async () => {
    const writeText = mockClipboard()
    stubResult()

    renderPanel()
    fillText()
    await userEvent.click(
      screen.getByRole('button', { name: 'Create embedding' })
    )
    await screen.findByTestId('embedding-card')
    await userEvent.click(screen.getByRole('button', { name: 'Copy JSON' }))

    expect(writeText).toHaveBeenCalledWith(JSON.stringify(VECTOR))
    expect(await screen.findByText('Embedding copied')).toBeInTheDocument()
  })

  it('notifies when the clipboard is unavailable', async () => {
    const writeText = mockClipboard()
    writeText.mockRejectedValueOnce(new Error('denied'))
    stubResult()

    renderPanel()
    fillText()
    await userEvent.click(
      screen.getByRole('button', { name: 'Create embedding' })
    )
    await screen.findByTestId('embedding-card')
    await userEvent.click(screen.getByRole('button', { name: 'Copy JSON' }))

    expect(await screen.findByText('Copy failed')).toBeInTheDocument()
  })

  it('replaces the result on a newer success', async () => {
    let result: unknown = { embedding: [1, 2, 3], usedTokens: 5 }
    const mock = jest.fn<typeof fetch>(() =>
      Promise.resolve(jsonResponse(200, result))
    )
    setFetch(mock)

    renderPanel()
    fillText()
    await userEvent.click(
      screen.getByRole('button', { name: 'Create embedding' })
    )
    expect(await screen.findByText('Dimensions: 3')).toBeInTheDocument()

    result = { embedding: [9, 9], usedTokens: 7 }
    await userEvent.click(
      screen.getByRole('button', { name: 'Create embedding' })
    )

    expect(await screen.findByText('Dimensions: 2')).toBeInTheDocument()
    expect(screen.getByText('Used tokens: 7')).toBeInTheDocument()
    expect(screen.queryByText('Dimensions: 3')).toBeNull()
  })

  it('shows a pending indicator and disables submission while in flight', async () => {
    let resolveCreate: ((response: Response) => void) | undefined
    const mock = jest.fn<typeof fetch>(
      () =>
        new Promise<Response>((resolve) => {
          resolveCreate = resolve
        })
    )
    setFetch(mock)

    renderPanel()
    fillText()
    await userEvent.click(
      screen.getByRole('button', { name: 'Create embedding' })
    )

    const submit = screen.getByRole('button', {
      name: 'loading Create embedding',
    })
    expect(submit).toBeDisabled()
    expect(submit.className).toContain('ant-btn-loading')

    resolveCreate?.(jsonResponse(200, RESULT))

    expect(await screen.findByTestId('embedding-card')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Create embedding' })
    ).toBeEnabled()
  })

  it('notifies and re-enables submission when the request fails', async () => {
    const mock = jest.fn<typeof fetch>(() =>
      Promise.resolve(
        jsonResponse(500, {
          title: 'Internal Server Error',
          status: 500,
          detail: 'GIGA_CHAT_INTEGRATION_FAILURE',
        })
      )
    )
    setFetch(mock)

    renderPanel()
    fillText()
    await userEvent.click(
      screen.getByRole('button', { name: 'Create embedding' })
    )

    expect(await screen.findByText('Server Error')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Create embedding' })
    ).toBeEnabled()
    expect(screen.queryByTestId('embedding-card')).toBeNull()
  })
})
