import { describe, expect, it, jest, afterEach } from '@jest/globals'
import { render, screen, within } from '@testing-library/react'
import type { RenderResult } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App as AntdApp } from 'antd'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AskPanel } from './AskPanel'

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

const urlString = (input: RequestInfo | URL): string => {
  if (typeof input === 'string') {
    return input
  }
  if (input instanceof URL) {
    return input.href
  }
  return input.url
}

const renderPanel = (): RenderResult => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <AntdApp>
      <QueryClientProvider client={queryClient}>
        <AskPanel />
      </QueryClientProvider>
    </AntdApp>
  )
}

const CATALOG = [
  'GigaChat (salutedevices)',
  'GigaChat-Pro (salutedevices)',
  'GigaChat-Max-preview (salutedevices)',
  'Embeddings (salutedevices)',
]

const ANSWER = {
  messages: ['First', 'Second'],
  usage: {
    promptTokens: 10,
    completionTokens: 5,
    precachedPromptTokens: 0,
    totalTokens: 15,
  },
}

const stubApi = (
  answer: unknown = ANSWER,
  models: string[] = CATALOG
): jest.Mock<typeof fetch> => {
  const mock = jest.fn<typeof fetch>((url: RequestInfo | URL) => {
    if (urlString(url).includes('/ask')) {
      return Promise.resolve(jsonResponse(200, answer))
    }
    return Promise.resolve(jsonResponse(200, { models }))
  })
  setFetch(mock)
  return mock
}

const askBodies = (mock: jest.Mock<typeof fetch>): unknown[] =>
  mock.mock.calls
    .filter((call) => urlString(call[0]).includes('/ask'))
    .map((call) => JSON.parse(call[1]?.body as string) as unknown)

const typePromptAndAsk = async (prompt: string): Promise<void> => {
  await userEvent.type(
    await screen.findByRole('textbox', { name: 'Prompt' }),
    prompt
  )
  await userEvent.click(screen.getByRole('button', { name: 'Ask' }))
}

afterEach(() => {
  jest.restoreAllMocks()
  delete (globalThis as { fetch?: typeof fetch }).fetch
})

describe('AskPanel', () => {
  it('shows a loading indicator and no ask control while fetching', () => {
    setFetch(jest.fn<typeof fetch>(() => new Promise<Response>(() => {})))

    renderPanel()

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ask' })).toBeNull()
  })

  it('shows an error with retry and populates the selector after a successful retry', async () => {
    setFetch(
      jest
        .fn<typeof fetch>()
        .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        .mockImplementation(() =>
          Promise.resolve(jsonResponse(200, { models: CATALOG }))
        )
    )

    renderPanel()

    expect(
      await screen.findByText('Failed to load AI models')
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ask' })).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('combobox')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ask' })).toBeInTheDocument()
  })

  it('shows an explicit message when no catalog model is ask-accepted', async () => {
    stubApi(ANSWER, [
      'Embeddings (salutedevices)',
      'GigaChat-preview (salutedevices)',
    ])

    renderPanel()

    expect(
      await screen.findByText('No models are available for asking questions.')
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ask' })).toBeNull()
  })

  it('offers only mapped ask-accepted models and preselects the first', async () => {
    stubApi()

    renderPanel()

    const select = await screen.findByRole('combobox')
    expect(document.querySelector('.ant-select-content')).toHaveAttribute(
      'title',
      'GigaChat'
    )

    await userEvent.click(select)

    const options = document.querySelectorAll('.ant-select-item-option')
    expect(options).toHaveLength(2)
    expect(screen.getByTitle('GigaChat-Pro')).toBeInTheDocument()
    expect(screen.queryByTitle('GigaChat-Max-preview')).toBeNull()
    expect(screen.queryByTitle('Embeddings')).toBeNull()
  })

  it('gates submission on a non-empty prompt', async () => {
    stubApi()

    renderPanel()

    const askButton = await screen.findByRole('button', { name: 'Ask' })
    expect(askButton).toBeDisabled()

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Prompt' }),
      'Hello there'
    )

    expect(askButton).toBeEnabled()
  })

  it('sends model, prompt and useEmbeddings=false and renders the answer with usage', async () => {
    const mock = stubApi()

    renderPanel()
    await typePromptAndAsk('What is Java?')

    const card = await screen.findByTestId('answer-card')
    expect(screen.getByText('First')).toBeInTheDocument()
    expect(screen.getByText('Second')).toBeInTheDocument()
    expect(card.textContent?.indexOf('First')).toBeLessThan(
      card.textContent?.indexOf('Second') ?? 0
    )
    const usage = screen.getByTestId('answer-usage')
    expect(usage).toHaveTextContent('prompt: 10')
    expect(usage).toHaveTextContent('completion: 5')
    expect(usage).toHaveTextContent('total: 15')

    expect(askBodies(mock)).toEqual([
      { model: 'GigaChat', prompt: 'What is Java?', useEmbeddings: false },
    ])
    expect(
      mock.mock.calls.some((call) => call[0] === '/api/v1/ai-agent/ask')
    ).toBe(true)
  })

  it('sends useEmbeddings=true when the knowledge-base switch is on', async () => {
    const mock = stubApi()

    renderPanel()
    await screen.findByRole('textbox', { name: 'Prompt' })
    await userEvent.click(
      screen.getByRole('switch', { name: 'Use knowledge base' })
    )
    await typePromptAndAsk('grounded question')

    await screen.findByTestId('answer-card')
    expect(askBodies(mock)).toEqual([
      {
        model: 'GigaChat',
        prompt: 'grounded question',
        useEmbeddings: true,
      },
    ])
  })

  it('replaces the answer on a second single-shot ask', async () => {
    let answer: unknown = { messages: ['Old'], usage: ANSWER.usage }
    const mock = jest.fn<typeof fetch>((url: RequestInfo | URL) => {
      if (urlString(url).includes('/ask')) {
        return Promise.resolve(jsonResponse(200, answer))
      }
      return Promise.resolve(jsonResponse(200, { models: CATALOG }))
    })
    setFetch(mock)

    renderPanel()
    await typePromptAndAsk('first question')
    expect(await screen.findByText('Old')).toBeInTheDocument()

    answer = { messages: ['New'], usage: ANSWER.usage }
    const prompt = screen.getByRole('textbox', { name: 'Prompt' })
    await userEvent.clear(prompt)
    await typePromptAndAsk('second question')

    expect(await screen.findByText('New')).toBeInTheDocument()
    expect(screen.queryByText('Old')).toBeNull()
    expect(askBodies(mock)).toEqual([
      { model: 'GigaChat', prompt: 'first question', useEmbeddings: false },
      { model: 'GigaChat', prompt: 'second question', useEmbeddings: false },
    ])
  })

  it('shows a pending indicator and disables submission while the ask is in flight', async () => {
    let resolveAsk: ((response: Response) => void) | undefined
    const mock = jest.fn<typeof fetch>((url: RequestInfo | URL) => {
      if (urlString(url).includes('/ask')) {
        return new Promise<Response>((resolve) => {
          resolveAsk = resolve
        })
      }
      return Promise.resolve(jsonResponse(200, { models: CATALOG }))
    })
    setFetch(mock)

    renderPanel()
    await userEvent.type(
      await screen.findByRole('textbox', { name: 'Prompt' }),
      'slow question'
    )
    await userEvent.click(screen.getByRole('button', { name: 'Ask' }))

    const askButton = screen.getByRole('button', { name: 'loading Ask' })
    expect(askButton).toBeDisabled()
    expect(askButton.className).toContain('ant-btn-loading')

    resolveAsk?.(jsonResponse(200, ANSWER))

    expect(await screen.findByTestId('answer-card')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ask' })).toBeEnabled()
  })

  it('notifies and re-enables submission when the ask fails', async () => {
    const mock = jest.fn<typeof fetch>((url: RequestInfo | URL) => {
      if (urlString(url).includes('/ask')) {
        return Promise.resolve(
          jsonResponse(500, {
            title: 'Internal Server Error',
            status: 500,
            detail: 'boom',
          })
        )
      }
      return Promise.resolve(jsonResponse(200, { models: CATALOG }))
    })
    setFetch(mock)

    renderPanel()
    await typePromptAndAsk('doomed question')

    expect(await screen.findByText('Server Error')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ask' })).toBeEnabled()
    expect(screen.queryByTestId('answer-card')).toBeNull()
  })

  it('renders answer messages as Markdown', async () => {
    stubApi({
      messages: ['# Title\n\n**bold** and `code`\n\n- item one\n- item two'],
      usage: ANSWER.usage,
    })

    renderPanel()
    await typePromptAndAsk('markdown question')

    const card = await screen.findByTestId('answer-card')
    expect(
      within(card).getByRole('heading', { name: 'Title', level: 1 })
    ).toBeInTheDocument()
    expect(within(card).getByText('bold').tagName).toBe('STRONG')
    expect(within(card).getByText('code').tagName).toBe('CODE')
    expect(within(card).getAllByRole('listitem')).toHaveLength(2)
    expect(card.textContent).not.toContain('**')
  })

  it('does not render raw HTML from answer messages', async () => {
    stubApi({
      messages: ['<script>alert(1)</script>safe text'],
      usage: ANSWER.usage,
    })

    renderPanel()
    await typePromptAndAsk('html question')

    const card = await screen.findByTestId('answer-card')
    expect(card.querySelector('script')).toBeNull()
    expect(card.textContent).toContain('<script>alert(1)</script>safe text')
    expect(within(card).getByText(/safe text/)).toBeInTheDocument()
  })
})
