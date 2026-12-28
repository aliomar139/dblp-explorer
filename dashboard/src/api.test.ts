import { afterEach, expect, test, vi } from 'vitest'
import { get } from './api'

afterEach(() => { vi.unstubAllGlobals() })

test('GET preserves a missing record status and the server detail', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ detail: 'No paper' }, { status: 404 }))
  await expect(get('/missing')).rejects.toMatchObject({ status: 404, message: 'No paper' })
})

test('GET preserves the status even when an error response is not JSON', async () => {
  vi.stubGlobal('fetch', async () => new Response('Unavailable', { status: 500 }))
  await expect(get('/unavailable')).rejects.toMatchObject({ status: 500, message: 'Request failed (500). Please try again.' })
})
