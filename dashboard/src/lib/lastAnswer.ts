import type { AssistantResponse } from '../api'

type LastAnswer = { question: string; result: AssistantResponse }
const KEY = 'dblp-assistant-answer'
// A failed write can leave an older answer in storage. Prefer the newer one in this tab.
let fallback: LastAnswer | null | undefined

export function writeLastAnswer(answer: LastAnswer | null) {
  try {
    if (answer) sessionStorage.setItem(KEY, JSON.stringify(answer))
    else sessionStorage.removeItem(KEY)
    fallback = undefined
  } catch {
    fallback = answer
  }
}

export function readLastAnswer(): LastAnswer | null {
  if (fallback !== undefined) return fallback
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const { question, result }: LastAnswer = JSON.parse(raw)
    if (typeof question !== 'string' || !question.trim()
      || typeof result.answer !== 'string' || !result.answer.trim()
      || typeof result.request_id !== 'string'
      || !['answered', 'ambiguous', 'not_found', 'insufficient_evidence', 'outside_scope'].includes(result.status)
      || (result.is_all_papers !== undefined && typeof result.is_all_papers !== 'boolean')
      || (result.export_query != null && typeof result.export_query !== 'string')) return null

    // Check the nested fields the page renders, including links back to DBLP records.
    if (!Array.isArray(result.sources) || !result.sources.every(source =>
      ['paper', 'author', 'venue', 'topic'].includes(source.kind) && Number.isInteger(source.id)
      && source.href === `/${source.kind}s/${source.id}` && typeof source.title === 'string'
      && (source.detail == null || typeof source.detail === 'string'))) return null
    if (!Array.isArray(result.claims) || !result.claims.every(claim =>
      typeof claim.claim_id === 'string' && typeof claim.text === 'string'
      && Array.isArray(claim.source_refs) && claim.source_refs.every(ref => typeof ref === 'string')
      && Array.isArray(claim.calculation_refs) && claim.calculation_refs.every(Number.isInteger))) return null
    if (!Array.isArray(result.calculations) || !result.calculations.every(item =>
      typeof item.description === 'string' && typeof item.database_version === 'string')) return null
    return { question, result }
  } catch {
    return null
  }
}
