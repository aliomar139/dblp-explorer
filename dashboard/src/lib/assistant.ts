import { api, type AssistantResponse } from '../api'
import { writeLastAnswer } from './lastAnswer'

export async function askAssistant(
  question: string,
  signal: AbortSignal,
  onResult: (result: AssistantResponse) => void,
  onStatus: (message: string) => void,
) {
  let result: AssistantResponse | undefined
  try {
    const complete = await api.assistantQueryStream(
      question,
      init => {
        if (signal.aborted) return
        result = { ...init, answer: '', claims: [] }
        onResult(result)
      },
      token => {
        if (signal.aborted || !result) return
        result = { ...result, answer: result.answer + token }
        onResult(result)
      },
      message => { if (!signal.aborted) onStatus(message) },
      signal,
    )
    if (!complete) return
  } catch (cause) {
    // The sample backend can answer without streaming. Stopping must never retry.
    if (signal.aborted) return
    try {
      result = await api.assistantQuery(question, signal)
      if (!signal.aborted) onResult(result)
    } catch {
      if (!signal.aborted) throw cause
    }
  }
  if (!signal.aborted && result && result.status !== 'unavailable' && result.answer.trim()) {
    writeLastAnswer({ question, result })
  }
}
