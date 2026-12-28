import { afterEach, expect, test, vi } from 'vitest'
import { askAssistant } from './assistant'

afterEach(() => vi.unstubAllGlobals())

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
    { type: 'status', message: 'Searching' }, init, { type: 'token', token: 'First' }, { type: 'token', token: ' part' },
  ))
  vi.stubGlobal('fetch', request)
  const result = vi.fn()
  const status = vi.fn()
  await askAssistant('Question', new AbortController().signal, result, status)
  expect(status).toHaveBeenCalledWith('Searching')
  expect(result).toHaveBeenLastCalledWith(expect.objectContaining({ answer: 'First part', request_id: 'test' }))
  expect(request).toHaveBeenCalledTimes(1)
})
