import { afterEach, expect, test, vi } from 'vitest'
import { askAssistant } from './assistant'
import { readLastAnswer, writeLastAnswer } from './lastAnswer'

afterEach(() => {
  storage()
  writeLastAnswer(null)
  vi.unstubAllGlobals()
})

const init = { type: 'init', status: 'answered', request_id: 'test', sources: [], calculations: [] }
const error = { type: 'error', message: 'No model available' }
const stream = (...events: object[]) => new Response(events.map(data => `data: ${JSON.stringify(data)}\n\n`).join(''))

test('stopping before the first reply does not start a second request', async () => {
  const controller = new AbortController()
  const request = vi.fn().mockRejectedValue(new DOMException('Stopped', 'AbortError'))
  vi.stubGlobal('fetch', request)
  const pending = askAssistant('Question', controller.signal, vi.fn(), vi.fn())
  controller.abort()
  await pending
  expect(request).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/\/query\/stream$/), expect.objectContaining({ signal: controller.signal }))
})

test('stopping keeps the partial answer and ignores buffered events and errors', async () => {
  const controller = new AbortController()
  const request = vi.fn().mockResolvedValue(stream(
    init, { type: 'token', token: 'First' }, { type: 'token', token: ' late' },
    { type: 'status', message: 'Late status' }, init, error,
  ))
  vi.stubGlobal('fetch', request)
  const answers: string[] = []
  const status = vi.fn()
  await askAssistant('Question', controller.signal, result => {
    answers.push(result.answer)
    if (result.answer) controller.abort()
  }, status)
  expect(answers).toEqual(['', 'First'])
  expect(status).not.toHaveBeenCalled()
  expect(request).toHaveBeenCalledTimes(1)
})

test('a stream failure retries once with the same signal', async () => {
  const { signal } = new AbortController()
  const request = vi.fn().mockResolvedValueOnce(stream(error)).mockResolvedValueOnce(Response.json({ answer: 'Fallback' }))
  vi.stubGlobal('fetch', request)
  const result = vi.fn()
  await askAssistant('Question', signal, result, vi.fn())
  expect(request).toHaveBeenCalledTimes(2)
  expect(request).toHaveBeenLastCalledWith(expect.stringMatching(/\/query$/), expect.objectContaining({ signal }))
  expect(result).toHaveBeenCalledExactlyOnceWith({ answer: 'Fallback' })
})

test('a fallback that finishes after a stop cannot replace the answer', async () => {
  const controller = new AbortController()
  const request = vi.fn().mockResolvedValueOnce(stream(error)).mockImplementationOnce(() => {
    controller.abort()
    return Response.json({ answer: 'Too late' })
  })
  vi.stubGlobal('fetch', request)
  const result = vi.fn()
  await askAssistant('Question', controller.signal, result, vi.fn())
  expect(request).toHaveBeenCalledTimes(2)
  expect(result).not.toHaveBeenCalled()
})

test('a complete stream publishes its status and accumulates tokens without retrying', async () => {
  const request = vi.fn().mockResolvedValue(stream(
    { type: 'status', message: 'Searching' }, init, { type: 'token', token: 'First' }, { type: 'token', token: ' part' }, { type: 'done' },
  ))
  vi.stubGlobal('fetch', request)
  const result = vi.fn()
  const status = vi.fn()
  await askAssistant('Question', new AbortController().signal, result, status)
  expect(status).toHaveBeenCalledWith('Searching')
  expect(result).toHaveBeenLastCalledWith(expect.objectContaining({ answer: 'First part', request_id: 'test' }))
  expect(request).toHaveBeenCalledTimes(1)
})

function storage(initial: string | null = null) {
  let value = initial
  const session = {
    getItem: () => value,
    setItem: vi.fn((_key: string, raw: string) => { value = raw }),
    removeItem: vi.fn(() => { value = null }),
  }
  vi.stubGlobal('sessionStorage', session)
  return session
}

const source = { kind: 'paper', id: 1, title: 'A paper', href: '/papers/1' }
const catalog = { ...init, sources: [source], is_all_papers: true, export_query: 'All records' }

test('restores just the completed answer, with its question, links and export', async () => {
  const session = storage()
  const request = vi.fn().mockResolvedValue(stream(catalog, { type: 'token', token: 'One' },
    { type: 'token', token: ' paper' }, { type: 'done' }))
  vi.stubGlobal('fetch', request)
  await askAssistant('Which papers?', new AbortController().signal, vi.fn(), vi.fn())
  expect(session.setItem).toHaveBeenCalledTimes(1)
  expect(readLastAnswer()).toEqual({ question: 'Which papers?', result: { ...catalog, answer: 'One paper', claims: [] } })
  expect(request).toHaveBeenCalledTimes(1)
  writeLastAnswer(null)
  expect(readLastAnswer()).toBeNull()
  expect(session.removeItem).toHaveBeenCalledOnce()
})

test('a completed fallback survives truncated, unavailable and failed replies', async () => {
  storage()
  const answer = { ...init, answer: 'Saved', claims: [] }
  const request = vi.fn().mockResolvedValueOnce(stream(error)).mockResolvedValueOnce(Response.json(answer))
    .mockResolvedValueOnce(stream(init, { type: 'token', token: 'Partial' }))
    .mockResolvedValueOnce(stream({ ...init, status: 'unavailable' }, { type: 'token', token: 'Unavailable' }, { type: 'done' }))
    .mockResolvedValueOnce(stream(error)).mockRejectedValueOnce(new Error('Failed'))
  vi.stubGlobal('fetch', request)
  const ask = (query: string) => askAssistant(query, new AbortController().signal, vi.fn(), vi.fn())
  await ask('First')
  await ask('Cut short')
  await ask('Unavailable')
  await expect(ask('Failed')).rejects.toThrow('No model available')
  expect(readLastAnswer()).toEqual({ question: 'First', result: answer })
  expect(request).toHaveBeenCalledTimes(6)
})

test('a stopped stream cannot save buffered text even if a done event follows', async () => {
  const session = storage()
  const controller = new AbortController()
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(stream(init, { type: 'token', token: 'First' }, { type: 'done' })))
  await askAssistant('Stop', controller.signal, result => { if (result.answer) controller.abort() }, vi.fn())
  expect(session.setItem).not.toHaveBeenCalled()
})

test('a blocked tab can still show and clear a completed answer', async () => {
  const blocked = () => { throw new Error('Storage blocked') }
  vi.stubGlobal('sessionStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
  expect(readLastAnswer()).toBeNull()
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(stream(init, { type: 'token', token: 'Answer' }, { type: 'done' })))
  await askAssistant('Question', new AbortController().signal, vi.fn(), vi.fn())
  expect(readLastAnswer()?.result.answer).toBe('Answer')
  writeLastAnswer(null)
  expect(readLastAnswer()).toBeNull()
})

test('invalid storage cannot break the answer page or supply arbitrary links', () => {
  const saved = (fields: object) => JSON.stringify({ question: 'Question', result: { ...init, answer: 'Result', claims: [], ...fields } })
  for (const raw of ['bad JSON', 'null', '{}', saved({ sources: [null] }), saved({ claims: [{}] }),
    saved({ calculations: [null] }), saved({ sources: [{ ...source, href: '//example.org' }] })]) {
    storage(raw)
    expect(readLastAnswer()).toBeNull()
  }
})
