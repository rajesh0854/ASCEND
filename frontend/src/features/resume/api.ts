import { api } from '@/lib/api'
import type { Design, ResumeData, ResumeFull, ResumeSummary } from './types'

export const resumeApi = {
  profile: () => api.get<{ data: ResumeData; updated_at: string }>('/api/resume/profile'),
  saveProfile: (data: ResumeData) => api.put<{ data: ResumeData; updated_at: string }>('/api/resume/profile', { data }),
  importText: (text: string) => api.post<{ data: ResumeData }>('/api/resume/profile/import-text', { text }),
  importPdf: (file: File) => { const fd = new FormData(); fd.append('file', file); return api.upload<{ data: ResumeData }>('/api/resume/profile/import-pdf', fd) },
  list: () => api.get<ResumeSummary[]>('/api/resume/resumes'),
  gallery: () => api.get<(ResumeSummary & { data: ResumeData; design: Design })[]>('/api/resume/resumes?preview=1'),
  get: (id: number) => api.get<ResumeFull>(`/api/resume/resumes/${id}`),
  create: (b: { name?: string; jd_text?: string; base_id?: number | null; design?: Partial<Design> }) => api.post<ResumeFull>('/api/resume/resumes', b),
  update: (id: number, b: Partial<Pick<ResumeFull, 'name' | 'company' | 'role' | 'jd_text' | 'data' | 'design' | 'suggestions'>>) =>
    api.put<ResumeFull>(`/api/resume/resumes/${id}`, b),
  analyze: (id: number) => api.post<ResumeFull>(`/api/resume/resumes/${id}/analyze`),
  tailor: (id: number) => api.post<ResumeFull>(`/api/resume/resumes/${id}/tailor`),
  bullet: (id: number, text: string, action: string, context: string) =>
    api.post<{ text: string; unchanged: boolean }>(`/api/resume/resumes/${id}/bullet`, { text, action, context }),
  duplicate: (id: number) => api.post<ResumeFull>(`/api/resume/resumes/${id}/duplicate`),
  remove: (id: number) => api.del(`/api/resume/resumes/${id}`),
  printToken: (id: number) => api.post<{ token: string }>(`/api/resume/resumes/${id}/print-token`),
}

export async function downloadPdf(id: number) {
  const res = await fetch(`/api/resume/resumes/${id}/pdf`, { credentials: 'include' })
  if (!res.ok) {
    let msg = 'PDF export failed'
    try { msg = (await res.json()).detail ?? msg } catch { /* ignore */ }
    throw new Error(msg)
  }
  const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? 'Resume.pdf'
  const url = URL.createObjectURL(await res.blob())
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
