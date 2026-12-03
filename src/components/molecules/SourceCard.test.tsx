import { describe, expect, it, jest, afterEach } from '@jest/globals'
import { act, render, screen, within } from '@testing-library/react'
import type { RenderResult } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App as AntdApp } from 'antd'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SourceCard, toProgressPercent } from './SourceCard'
import type { SourceWithTagsDto } from '@api/sources'

const source: SourceWithTagsDto = {
  id: 5,
  name: 'Джошуа Блох - Джава. Эффективное программирование',
  description:
    'Классический справочник по лучшим практикам программирования на Java.',
  tags: [
    'java',
    'программирование',
    'язык программирования',
    'разработка',
    'программное обеспечение',
    'лучшие практики',
    'эффективные программы',
  ],
  hfsDocId: 'd2fc356f-475a-41cb-8787-fe41469533f6',
}

const jsonResponse = (status: number, body: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  }) as Response

const setFetch = (mock: typeof fetch): void => {
  ;(globalThis as unknown as { fetch: typeof fetch }).fetch = mock
}

const renderCard = (
  cardSource: SourceWithTagsDto,
  props?: { selectedTags?: string[]; onTagToggle?: (tag: string) => void }
): RenderResult => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <AntdApp>
      <QueryClientProvider client={queryClient}>
        <SourceCard source={cardSource} {...props} />
      </QueryClientProvider>
    </AntdApp>
  )
}

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
  delete (globalThis as { fetch?: typeof fetch }).fetch
})

describe('toProgressPercent', () => {
  it('rounds a 0..100 progress value to a percent', () => {
    expect(toProgressPercent(0)).toBe(0)
    expect(toProgressPercent(25)).toBe(25)
    expect(toProgressPercent(33.3)).toBe(33)
    expect(toProgressPercent(100)).toBe(100)
  })

  it('clamps out-of-range values', () => {
    expect(toProgressPercent(-5)).toBe(0)
    expect(toProgressPercent(150)).toBe(100)
  })
})

describe('SourceCard', () => {
  it('renders name, description and tags verbatim', () => {
    renderCard(source)

    expect(screen.getByText(source.name ?? '')).toBeInTheDocument()
    expect(screen.getByText(source.description ?? '')).toBeInTheDocument()
    expect(screen.getByText('java')).toBeInTheDocument()
    expect(screen.getByText('программирование')).toBeInTheDocument()
    expect(screen.getByText('язык программирования')).toBeInTheDocument()
  })

  it('renders every tag without an overflow chip', () => {
    renderCard(source)

    for (const tag of source.tags ?? []) {
      expect(screen.getByText(tag)).toBeInTheDocument()
    }
    expect(screen.queryByText(/^\+\d+$/)).not.toBeInTheDocument()
  })

  it('toggles the tag filter when a tag is clicked', async () => {
    const onTagToggle = jest.fn<(tag: string) => void>()
    renderCard(source, { onTagToggle })

    await userEvent.click(screen.getByText('java'))

    expect(onTagToggle).toHaveBeenCalledWith('java')
  })

  it('highlights tags active in the filter', () => {
    renderCard(source, { selectedTags: ['java'] })

    expect(screen.getByText('java').closest('.ant-tag')).toHaveClass(
      'ant-tag-processing'
    )
  })

  it('pins the recalculate action to the bottom of the card', () => {
    renderCard(source)

    expect(
      screen
        .getByRole('button', { name: 'Recalculate embeddings' })
        .closest('.mt-auto')
    ).not.toBeNull()
  })

  it('omits description and tag chips when they are absent', () => {
    const { container } = renderCard({ id: 8, name: 'Без описания' })

    expect(screen.getByText('Без описания')).toBeInTheDocument()
    expect(container.querySelector('.ant-tag')).toBeNull()
  })

  it('falls back to a source label when the name is missing', () => {
    renderCard({ id: 22 })

    expect(screen.getByText('Source 22')).toBeInTheDocument()
  })

  it('never renders the internal storage id', () => {
    renderCard(source)

    expect(screen.queryByText(source.hfsDocId ?? '')).not.toBeInTheDocument()
  })

  it('clamps title and description with ellipsis', () => {
    const { container } = renderCard(source)

    expect(container.querySelectorAll('.ant-typography-ellipsis')).toHaveLength(
      2
    )
  })
})

describe('SourceCard recalculation confirmation', () => {
  it('asks for confirmation naming the source before sending any request', async () => {
    const fetchMock = jest.fn<typeof fetch>()
    setFetch(fetchMock)
    renderCard(source)

    await userEvent.click(
      screen.getByRole('button', { name: 'Recalculate embeddings' })
    )

    expect(
      await screen.findByText('Recalculate embeddings?')
    ).toBeInTheDocument()
    expect(
      screen.getByText(`"${source.name ?? ''}" will be re-embedded.`, {
        exact: false,
      })
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends no request when the confirmation is cancelled', async () => {
    const fetchMock = jest.fn<typeof fetch>()
    setFetch(fetchMock)
    renderCard(source)

    await userEvent.click(
      screen.getByRole('button', { name: 'Recalculate embeddings' })
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }))

    expect(fetchMock).not.toHaveBeenCalled()
    expect(
      screen.getByRole('button', { name: 'Recalculate embeddings' })
    ).toBeEnabled()
  })

  it('POSTs the source id when the action is confirmed', async () => {
    const fetchMock = jest.fn<typeof fetch>(() =>
      Promise.resolve(jsonResponse(200, { taskId: 42 }))
    )
    setFetch(fetchMock)
    renderCard(source)

    await userEvent.click(
      screen.getByRole('button', { name: 'Recalculate embeddings' })
    )
    await userEvent.click(
      await screen.findByRole('button', { name: 'Recalculate' })
    )

    await screen.findByRole('button', { name: 'Recalculate embeddings' })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/embeddings/recalculation/enqueue',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ sourceId: 5 }),
      })
    )
  })

  it('notifies and re-enables the action when enqueue fails', async () => {
    setFetch(
      jest
        .fn<typeof fetch>()
        .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    )
    renderCard(source)

    await userEvent.click(
      screen.getByRole('button', { name: 'Recalculate embeddings' })
    )
    await userEvent.click(
      await screen.findByRole('button', { name: 'Recalculate' })
    )

    expect(await screen.findByText('Server Error')).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: 'Recalculate embeddings' })
    ).toBeEnabled()
  })

  it('disables the action when the source has no id', () => {
    renderCard({ name: 'Без идентификатора' })

    expect(
      screen.getByRole('button', { name: 'Recalculate embeddings' })
    ).toBeDisabled()
  })
})

describe('SourceCard recalculation lifecycle', () => {
  const taskResponse = (status: string, progress: number): Response =>
    jsonResponse(200, { taskId: 42, status, progress })

  const confirmRecalculation = async (
    user: ReturnType<typeof userEvent.setup>
  ): Promise<void> => {
    await user.click(
      screen.getByRole('button', { name: 'Recalculate embeddings' })
    )
    await user.click(await screen.findByRole('button', { name: 'Recalculate' }))
  }

  it('shows progress and disables the action while the task runs', async () => {
    jest.useFakeTimers()
    const user = userEvent.setup({
      advanceTimers: (ms: number): void => jest.advanceTimersByTime(ms),
    })
    setFetch(
      jest
        .fn<typeof fetch>()
        .mockResolvedValueOnce(jsonResponse(200, { taskId: 42 }))
        .mockResolvedValue(taskResponse('STARTED', 25))
    )
    renderCard(source)

    await confirmRecalculation(user)

    expect(await screen.findByText('25%')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Recalculate embeddings' })
    ).toBeDisabled()
  })

  it('advances progress with polling and stops on success', async () => {
    jest.useFakeTimers()
    const user = userEvent.setup({
      advanceTimers: (ms: number): void => jest.advanceTimersByTime(ms),
    })
    const fetchMock = jest
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(200, { taskId: 42 }))
      .mockResolvedValueOnce(taskResponse('STARTED', 25))
      .mockResolvedValueOnce(taskResponse('STARTED', 60))
      .mockResolvedValue(taskResponse('SUCCESS', 100))
    setFetch(fetchMock)
    renderCard(source)

    await confirmRecalculation(user)
    expect(await screen.findByText('25%')).toBeInTheDocument()

    act((): void => {
      jest.advanceTimersByTime(2000)
    })
    expect(await screen.findByText('60%')).toBeInTheDocument()

    act((): void => {
      jest.advanceTimersByTime(2000)
    })
    expect(
      await screen.findByText('Recalculation complete')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Recalculate embeddings' })
    ).toBeEnabled()

    const callsAtSuccess = fetchMock.mock.calls.length
    act((): void => {
      jest.advanceTimersByTime(6000)
    })
    expect(fetchMock.mock.calls.length).toBe(callsAtSuccess)
  })

  it('stops polling and shows an error mark when the task fails', async () => {
    jest.useFakeTimers()
    const user = userEvent.setup({
      advanceTimers: (ms: number): void => jest.advanceTimersByTime(ms),
    })
    const fetchMock = jest
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(200, { taskId: 42 }))
      .mockResolvedValueOnce(taskResponse('STARTED', 20))
      .mockResolvedValue(taskResponse('ERROR', 20))
    setFetch(fetchMock)
    renderCard(source)

    await confirmRecalculation(user)
    expect(await screen.findByText('20%')).toBeInTheDocument()

    act((): void => {
      jest.advanceTimersByTime(2000)
    })
    expect(await screen.findByText('Recalculation failed')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Recalculate embeddings' })
    ).toBeEnabled()

    const callsAtError = fetchMock.mock.calls.length
    act((): void => {
      jest.advanceTimersByTime(6000)
    })
    expect(fetchMock.mock.calls.length).toBe(callsAtError)
  })

  it('keeps other cards actionable while one recalculates', async () => {
    jest.useFakeTimers()
    const user = userEvent.setup({
      advanceTimers: (ms: number): void => jest.advanceTimersByTime(ms),
    })
    setFetch(
      jest
        .fn<typeof fetch>()
        .mockResolvedValueOnce(jsonResponse(200, { taskId: 42 }))
        .mockResolvedValue(taskResponse('STARTED', 25))
    )
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
    render(
      <AntdApp>
        <QueryClientProvider client={queryClient}>
          <SourceCard source={source} />
          <SourceCard source={{ id: 8, name: 'Другой источник' }} />
        </QueryClientProvider>
      </AntdApp>
    )

    const cards = screen.getAllByTestId('source-card')
    const firstCard = cards[0]
    const secondCard = cards[1]
    if (!firstCard || !secondCard) {
      throw new Error('expected two source cards')
    }

    await user.click(
      within(firstCard).getByRole('button', { name: 'Recalculate embeddings' })
    )
    await user.click(await screen.findByRole('button', { name: 'Recalculate' }))

    expect(await screen.findByText('25%')).toBeInTheDocument()
    expect(
      within(secondCard).getByRole('button', {
        name: 'Recalculate embeddings',
      })
    ).toBeEnabled()
  })
})
