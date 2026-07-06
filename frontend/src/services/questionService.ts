import api from './api'
import type { Question } from '../types'

export interface QuestionCreatePayload {
  questionText: string
  correctAnswer: string
  wrongAnswers: string[]
  category: string
  difficulty: string
}

export const CATEGORIES = [
  'General Knowledge',
  'Science & Nature',
  'History',
  'Geography',
  'Sports',
  'Entertainment',
  'Technology',
] as const

export type Category = typeof CATEGORIES[number]

const questionService = {
  list: (params?: { source?: string; category?: string; difficulty?: string }) =>
    api.get<Question[]>('/questions', { params }).then((r) => r.data),

  create: (data: QuestionCreatePayload) =>
    api.post<Question>('/questions', data).then((r) => r.data),

  remove: (id: string) =>
    api.delete(`/questions/${id}`),
}

export default questionService
