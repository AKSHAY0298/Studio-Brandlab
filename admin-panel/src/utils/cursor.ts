import type { DocumentSnapshot, QueryDocumentSnapshot } from 'firebase/firestore'

export type FirestoreCursor = QueryDocumentSnapshot | DocumentSnapshot | null

export interface PaginationState {
  cursors: FirestoreCursor[]
  page: number
  pageSize: number
}

export function initialPagination(pageSize = 50): PaginationState {
  return { cursors: [null], page: 0, pageSize }
}

export function nextPage(state: PaginationState, lastDoc: FirestoreCursor): PaginationState {
  const cursors = [...state.cursors]
  if (cursors.length <= state.page + 1) cursors.push(lastDoc)
  return { ...state, page: state.page + 1, cursors }
}

export function prevPage(state: PaginationState): PaginationState {
  if (state.page === 0) return state
  return { ...state, page: state.page - 1 }
}

export function resetPagination(state: PaginationState): PaginationState {
  return { ...state, page: 0, cursors: [null] }
}

export function currentCursor(state: PaginationState): FirestoreCursor {
  return state.cursors[state.page] ?? null
}
