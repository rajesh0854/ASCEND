export type User = {
  id: number
  email: string
  name: string
  target_role: string
  experience_years: number
  interview_date: string | null
  resume_text: string
  daily_goal_minutes: number
  onboarded: boolean
  prefs: Record<string, unknown>
  created_at: string
}

export type Meta = { roles: Record<string, string>; categories: Record<string, string>; qtypes: Record<string, string> }

export type SystemStatus = {
  llm: { provider: string; live: boolean; key_present: boolean; quality_model: string | null; fast_model: string | null; error: string | null }
  stt: { engine: string; model: string; state: 'idle' | 'loading' | 'ready' | 'error' | 'disabled'; error: string | null; load_seconds: number | null; realtime_factor: number | null; requests: number }
  enrichment: { running: boolean; done: number; total: number; error: string | null; bank_total: number; bank_enriched: number }
}

export type QuestionItem = {
  id: number; text: string; category: string; qtype: string; difficulty: string
  topics: { id: string; title: string }[]; source: string; has_answer: boolean; bookmarked: boolean
  prepared?: boolean; attempts: number; best_score: number | null; last_score: number | null
}

export type KeyPoint = { point: string; importance: 'core' | 'bonus' }
export type Rubric = { key_points: KeyPoint[]; common_mistakes: string[] }

export type QuestionDetail = QuestionItem & {
  model_answer_md: string | null; rubric: Rubric | null; history: Attempt[]
}

export type Dimension = { name: string; score: number; evidence: string; comment: string }
export type Evaluation = {
  dimensions: Dimension[]; covered_points: string[]; missed_points: string[]; strengths: string[]
  improvements: string[]; improved_answer_md: string; summary: string
}
export type Delivery = {
  word_count: number; filler_count: number; fillers_per_100: number; top_fillers: { word: string; count: number }[]
  spoken: boolean; duration_s?: number; wpm?: number; pace?: 'slow' | 'good' | 'fast'; longest_pause_s?: number; pause_ratio?: number
}
export type Word = { w: string; start: number; end: number }

export type Attempt = {
  id: number; question_id: number | null; question_text: string; qtype: string; topics: string[]
  source: string; interview_id: number | null; seq: number; kind: 'main' | 'followup'
  status: 'pending' | 'done' | 'error'; error: string | null; score: number | null; skipped: boolean
  duration_s: number | null; audio_id: string | null; created_at: string
  answer_text?: string; code?: string | null; evaluation?: Evaluation | null; delivery?: Delivery | null; words?: Word[] | null
}

export type CurrentQuestion = {
  kind: 'main' | 'followup'; text: string; qtype: string; topics: string[]; question_id: number | null
  index: number; total: number; difficulty?: string
}

export type InterviewConfig = {
  count: number; source: 'bank' | 'ai' | 'mixed'; include_intro: boolean; followups: boolean
  answer_mode: 'voice' | 'text'; interviewer_voice: boolean; time_per_question_s?: number
}

export type InterviewReport = {
  overall: number; hire_signal: HireSignal; dimensions: { name: string; score: number }[]
  topics: { topic_id: string; title: string; score: number }[]
  delivery: { avg_wpm?: number; fillers_per_100?: number; speaking_s?: number }
  question_count: number; duration_s: number | null; summary: string; strengths: string[]
  focus_areas: { topic_id: string; title: string; why: string }[]; next_steps: string[]
}
export type HireSignal = 'strong_hire' | 'hire' | 'lean_hire' | 'lean_no_hire' | 'no_hire'

export type Interview = {
  id: number; title: string; config: InterviewConfig; status: 'ready' | 'active' | 'evaluating' | 'done' | 'abandoned'
  cursor: number; question_count: number; created_at: string; started_at: string | null; ended_at: string | null
  overall_score: number | null; hire_signal: HireSignal | null
  attempts?: Attempt[]; report?: InterviewReport | null; plan?: { text: string; qtype: string; topics: string[] }[]
  current?: CurrentQuestion | null
}

export type WeakTopic = { topic_id: string; title: string; track_id: string; mastery: number; relevance: number; evidence: number; missed: string[] }

export type Readiness = { score: number; coverage: number; by_track: Record<string, number> }

export type Dashboard = {
  readiness: Readiness; streak: { current: number; best: number; active_today: boolean }; xp: number
  level: { level: number; xp_into: number; xp_needed: number }; weak_topics: WeakTopic[]
  recent_interviews: Interview[]; avg_recent_score: number | null
  questions_attempted: number; days_to_interview: number | null; score_series: { date: string; score: number }[]
  comm?: { sessions: number; avg: number | null }; resumes?: number; week_activity: { date: string; count: number }[]
}

export type Analytics = {
  readiness: Readiness
  tracks: { id: string; title: string; color: string; score: number }[]
  topics: { topic_id: string; title: string; track_id: string; mastery: number; evidence: number; frequency: number; relevance: number }[]
  score_trend: { date: string; avg: number; count: number }[]
  interviews: { id: number; title: string; date: string; score: number | null; hire_signal: HireSignal | null }[]
  dimensions: { name: string; avg: number; n: number }[]
  qtypes: { qtype: string; avg: number; n: number }[]
  delivery: { date: string; wpm: number; fillers_per_100: number }[]
  coverage: { category: string; label: string; attempted: number; total: number }[]
  calendar: { date: string; count: number }[]
  comm_trend?: { date: string; score: number }[]
  totals: { attempts: number; interviews: number; comm_sessions?: number; xp: number; streak: { current: number; best: number } }
}

export type ChatMessage = { id: number; role: 'user' | 'model'; content: string; created_at: string }
export type ChatThread = { id: number; title: string; mode: string; topic_id: string | null; question_id: number | null; created_at: string; updated_at: string; messages?: ChatMessage[] }

export type Note = { id: number; title: string; content_md: string; tags: string[]; topic_id: string | null; question_id: number | null; pinned: boolean; created_at: string; updated_at: string }

export type TutorSuggestion = { topic_id: string | null; title: string; reason: string; missed: string[]; score: number | null; source: 'interview' | 'drill' | 'topic' }

export type CommExercise = { id: string; title: string; blurb: string; target_s: number; prep_s: number; skill: string; turns?: number }
export type CommPrompt = { exercise: string; title: string; text: string; audience: string; persona: string; opening: string; tips: string[]; script?: string; daily?: string }
export type CommTurn = { role: 'user' | 'model'; text: string }
export type CommDelivery = Delivery & {
  hedge_count: number; top_hedges: { word: string; count: number }[]; sentence_count: number; avg_sentence_words: number
  repeated_words: { word: string; count: number }[]; long_pauses?: number; fillers_per_min?: number
}
export type CommEvaluation = {
  summary: string; dimensions: { name: string; score: number; comment: string }[]; strengths: string[]
  improvements: { issue: string; instead: string }[]; grammar: { said: string; better: string }[]
  structure: { part: string; present: boolean; note: string }[]; polished_md: string; next_tip: string
}
export type CommAttempt = {
  id: number; exercise: string; title: string; prompt: CommPrompt; status: 'pending' | 'done' | 'error'; error: string | null
  score: number | null; parent_id: number | null; duration_s: number | null; audio_id: string | null; created_at: string
  transcript?: string; turns?: CommTurn[] | null; delivery?: CommDelivery | null; evaluation?: CommEvaluation | null
  previous?: { id: number; score: number | null; fillers_per_min: number | null; wpm: number | null; hedge_count: number | null; dimensions: { name: string; score: number }[] }
}
export type CommDaily = { date: string; exercise: string; exercise_title: string; prompt: CommPrompt; done: boolean; streak: number; practised_today: boolean }
export type CommPhrase = { id: number; kind: 'grammar' | 'rephrase'; said: string; better: string; learned: boolean; attempt_id: number | null; created_at: string }
export type CommStats = {
  sessions: number; avg: number | null; dimensions: { name: string; label: string; avg: number }[]; fillers_per_min: number | null
  focus: { dimension: string; label: string; avg: number | null; exercise: string } | null
  trend: { date: string; score: number; fillers_per_min: number | null; wpm: number | null; exercise: string }[]
}
