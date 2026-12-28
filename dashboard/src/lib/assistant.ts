import { api, type AssistantResponse } from '../api'

export async function askAssistant(
  question: string,
  signal: AbortSignal,
  onResult: (result: AssistantResponse) => void,
  onStatus: (message: string) => void,
) {
  let result: AssistantResponse | undefined
  try {
    await api.assistantQueryStream(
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
  } catch (cause) {
    // The sample backend can answer without streaming. Stopping must never retry.
    if (signal.aborted) return
    try {
      const response = await api.assistantQuery(question, signal)
      if (!signal.aborted) onResult(response)
    } catch {
      if (!signal.aborted) throw cause
    }
  }
}
