import type {
  HealthResponse,
  Form,
  FormField,
  Submission,
  SubmissionInvoice,
  Paginated,
  PaymentRequired,
  PaymentSettings,
  AppCard,
  PipelineFacets,
  PipelinePatch,
  PipelineSort,
  SubmissionStage,
  BookingSlots,
  CalendarStatus,
  TelegramSummary,
  WhatsAppSummary,
} from '@/types';
import { handlePlanLimit, type PlanLimitInfo } from './planLimit';
import type { GeneratedForm } from './generatedForm';
import type { EditOp, EditSnapshot } from './editOps';
import { workspaceToken, refreshWorkspaceToken, ensureWorkspaceToken } from './workspaceToken';
import { trackHostRequest } from './hostReady';
import type { AnalyticsRange, FormsAnalytics } from '@/types/formsAnalytics';

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

export function publicFormPath(formId: string) {
  return `/form/${formId}/view`;
}

export function publicFormUrl(formId: string) {
  return `${window.location.origin}${publicFormPath(formId)}`;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string | undefined,
    message: string,
    public limit?: PlanLimitInfo
  ) {
    super(message);
  }
}

async function errorFrom(res: Response): Promise<ApiError> {
  const body = await res.json().catch(() => null);
  const message = body?.message ?? body?.error ?? `${res.status} ${res.statusText}`;
  return new ApiError(res.status, body?.code ?? body?.error, message, body?.limit);
}

function raise(err: ApiError): never {
  handlePlanLimit(err);
  throw err;
}

 
function request<T>(path: string, init?: RequestInit, isRetry = false): Promise<T> {
  return trackHostRequest(() => send<T>(path, init, isRetry));
}

async function send<T>(path: string, init?: RequestInit, isRetry = false): Promise<T> {
  const needsToken = path.startsWith('/workspaces/');
 
  const token = needsToken ? await ensureWorkspaceToken() : '';
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(needsToken && token ? { authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  if (!res.ok) {
    const err = await errorFrom(res);
 
    if (err.code === 'workspace_token_expired' && needsToken && !isRetry) {
      const renewed = await refreshWorkspaceToken();
      if (renewed) return request<T>(path, init, true);
    }
    raise(err);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

/** Kept as a distinct name where the token is the point of the call. */
const authedRequest = request;

export const DEFAULT_WORKSPACE = 'default';

function ws(workspaceId: string) {
  return `/workspaces/${encodeURIComponent(workspaceId)}/forms`;
}

export function getHealth() {
  return request<HealthResponse>('/health');
}

export interface WorkspaceStats {
  totalForms: number;
  publishedForms: number;
  draftForms: number;
  totalViews: number;
  totalSubmissions: number;
}

export interface FormListResult extends Paginated<Form> {
  stats: WorkspaceStats;
}

export function listForms(
  workspaceId = DEFAULT_WORKSPACE,
  options: {
    page?: number;
    limit?: number;
    q?: string;
    sort?: string;
    status?: 'published' | 'draft';
  } = {}
) {
  const params = new URLSearchParams();
  if (options.page) params.set('page', String(options.page));
  if (options.limit) params.set('limit', String(options.limit));
  if (options.q) params.set('q', options.q);
  if (options.sort) params.set('sort', options.sort);
  if (options.status) params.set('status', options.status);
  const qs = params.toString();
  return request<FormListResult>(`${ws(workspaceId)}${qs ? `?${qs}` : ''}`);
}

export function getForm(id: string, workspaceId = DEFAULT_WORKSPACE) {
  return request<Form>(`${ws(workspaceId)}/${id}`);
}

export class DemoWorkspaceError extends ApiError {
  constructor() {
    super(403, 'demo_workspace', 'This is a read-only demo workspace.');
  }
}
 
export function generateFormDraft(
  prompt: string,
  workspaceId = DEFAULT_WORKSPACE,

  previous?: GeneratedForm,
  /** A photo of a form to build from — a base64 data URL. */
  image?: string
) {
  return authedRequest<{ form: GeneratedForm; note?: string }>(`${ws(workspaceId)}/generate`, {
    method: 'POST',
    body: JSON.stringify({
      prompt,
      ...(previous ? { previous } : {}),
      ...(image ? { image } : {}),
    }),
  });
}

/**
 * Ask what should change about a form that already exists.
 *
 * Answers with operations against the ids in `snapshot`, not with a form. That
 * is the difference between this and `generateFormDraft`: a generated form
 * replaces the canvas, and everything the author did not ask about — their
 * wording, their settings, the grids holding the layout together — goes with
 * it. Operations are applied in place, so what the model did not name is not
 * touched at all.
 */
export function requestFormEdit(
  prompt: string,
  snapshot: EditSnapshot,
  workspaceId = DEFAULT_WORKSPACE
) {
  return authedRequest<{ ops: EditOp[]; summary?: string }>(`${ws(workspaceId)}/edit`, {
    method: 'POST',
    body: JSON.stringify({ prompt, snapshot }),
  });
}

export function createForm(
  input: {
    name: string;
    title: string;
    description?: string;
    fields: FormField[];
    redirectUrl?: string;
    thankYouMessage?: string;
    hideHeader?: boolean;
    labelPlacement?: Form['labelPlacement'];
    submitLabel?: string;
    submitButtonSize?: Form['submitButtonSize'];
    submitButtonWidth?: Form['submitButtonWidth'];
    theme?: Form['theme'];
    steps?: Form['steps'];
    stepIndicator?: Form['stepIndicator'];
    showStepHeadings?: Form['showStepHeadings'];
    oneQuestionAtATime?: Form['oneQuestionAtATime'];
    collectIp?: boolean;
    notifications?: Form['notifications'];
  },
  workspaceId = DEFAULT_WORKSPACE
) {
  return request<Form>(ws(workspaceId), { method: 'POST', body: JSON.stringify(input) });
}

export function updateForm(id: string, input: Partial<Form>, workspaceId = DEFAULT_WORKSPACE) {
  return request<Form>(`${ws(workspaceId)}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteForm(id: string, workspaceId = DEFAULT_WORKSPACE) {
  return request<void>(`${ws(workspaceId)}/${id}`, { method: 'DELETE' });
}

export function listSubmissions(
  id: string,
  workspaceId = DEFAULT_WORKSPACE,
  options: {
    page?: number;
    limit?: number;
    status?: 'all' | 'read' | 'unread' | 'starred';
    from?: string;
    to?: string;
    /** Free text, matched across every answer. */
    q?: string;
    /** Exact-match filters, keyed by field id. */
    fieldFilters?: Record<string, string>;
    stage?: SubmissionStage;
    assignee?: string;
    tag?: string;
    sort?: PipelineSort;
  } = {}
) {
  const params = new URLSearchParams();
  if (options.page) params.set('page', String(options.page));
  if (options.limit) params.set('limit', String(options.limit));
  if (options.status && options.status !== 'all') params.set('status', options.status);
  if (options.from) params.set('from', options.from);
  if (options.to) params.set('to', options.to);
  if (options.q?.trim()) params.set('q', options.q.trim());
  if (options.stage) params.set('stage', options.stage);
  if (options.assignee) params.set('assignee', options.assignee);
  if (options.tag) params.set('tag', options.tag);
  if (options.sort && options.sort !== 'newest') params.set('sort', options.sort);

  for (const [fieldId, value] of Object.entries(options.fieldFilters ?? {})) {
    if (value) params.set(`f_${fieldId}`, value);
  }
  const qs = params.toString();
  return request<
    Paginated<Submission> & { retiredColumns: RetiredColumn[]; facets?: PipelineFacets }
  >(`${ws(workspaceId)}/${id}/submissions${qs ? `?${qs}` : ''}`);
}

export interface RetiredColumn {
  id: string;
  label: string;
}

export function updateSubmission(
  formId: string,
  submissionId: string,
  patch: Partial<Pick<Submission, 'read' | 'starred'>> & PipelinePatch,
  workspaceId = DEFAULT_WORKSPACE
) {
  return request<Submission>(`${ws(workspaceId)}/${formId}/submissions/${submissionId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function createSubmissionInvoice(formId: string, submissionId: string, workspaceId = DEFAULT_WORKSPACE) {
  return request<SubmissionInvoice>(`${ws(workspaceId)}/${formId}/submissions/${submissionId}/invoice`, {
    method: 'POST',
  });
}

export function addSubmissionNote(
  formId: string,
  submissionId: string,
  text: string,
  workspaceId = DEFAULT_WORKSPACE
) {
  return request<Submission>(`${ws(workspaceId)}/${formId}/submissions/${submissionId}/notes`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export function deleteSubmissionNote(
  formId: string,
  submissionId: string,
  noteId: string,
  workspaceId = DEFAULT_WORKSPACE
) {
  return request<Submission>(
    `${ws(workspaceId)}/${formId}/submissions/${submissionId}/notes/${encodeURIComponent(noteId)}`,
    { method: 'DELETE' }
  );
}

export function deleteSubmission(formId: string, submissionId: string, workspaceId = DEFAULT_WORKSPACE) {
  return request<void>(`${ws(workspaceId)}/${formId}/submissions/${submissionId}`, { method: 'DELETE' });
}

export function bulkDeleteSubmissions(formId: string, submissionIds: string[], workspaceId = DEFAULT_WORKSPACE) {
  return request<{ deletedCount: number }>(`${ws(workspaceId)}/${formId}/submissions/bulk-delete`, {
    method: 'POST',
    body: JSON.stringify({ ids: submissionIds }),
  });
}

export function bulkUpdateSubmissions(
  formId: string,
  submissionIds: string[],
  patch: Partial<Pick<Submission, 'read' | 'starred'>> & Omit<PipelinePatch, 'tags'>,
  workspaceId = DEFAULT_WORKSPACE
) {
  return request<{ matchedCount: number }>(`${ws(workspaceId)}/${formId}/submissions/bulk-update`, {
    method: 'POST',
    body: JSON.stringify({ ids: submissionIds, ...patch }),
  });
}

export function importSubmissions(
  formId: string,
  rows: Record<string, string>[],
  tags: string[],
  workspaceId = DEFAULT_WORKSPACE
) {
  return request<{ imported: number; skipped: number }>(`${ws(workspaceId)}/${formId}/submissions/import`, {
    method: 'POST',
    body: JSON.stringify({ rows, tags }),
  });
}

export interface SourceBreakdownEntry {
  source: string;
  count: number;
  won: number;
}

export type LeadSourceRange = '30d' | '90d' | '365d' | 'all';

export interface WorkspaceLeadSources {
  sources: SourceBreakdownEntry[];
  forms: number;
  legacyEmbeds: number;
}

export function getLeadSources(range: LeadSourceRange, workspaceId = DEFAULT_WORKSPACE) {
  return request<WorkspaceLeadSources>(`${ws(workspaceId)}/lead-sources?range=${range}`);
}

export interface CalendarBooking {
  id: string;
  formId: string;
  formName: string;
  start: string;
  end: string;
  submissionId?: string;
  name?: string;
  email?: string;
  meetLink?: string;
  eventLink?: string;
}

export interface BookingsCalendar {
  window: { since: string; until: string };
  forms: { id: string; title: string }[];
  bookings: CalendarBooking[];
  truncated: boolean;
}

export function getBookingsCalendar(from: Date, to: Date, workspaceId = DEFAULT_WORKSPACE) {
  const query = `from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`;
  return request<BookingsCalendar>(`${ws(workspaceId)}/bookings?${query}`);
}

export function getFormsAnalytics(
  query: { range: AnalyticsRange; formId: string | null; timezone: string; fresh?: boolean },
  workspaceId = DEFAULT_WORKSPACE
) {
  const params = new URLSearchParams({ range: query.range, tz: query.timezone });
  if (query.formId) params.set('formId', query.formId);
  if (query.fresh) params.set('fresh', '1');
  return request<FormsAnalytics>(`${ws(workspaceId)}/analytics?${params.toString()}`);
}

export interface DropOffEntry {
  fieldId: string;
  index: number;
  abandoned: number;
}

export interface Analytics {
  viewCount: number;
  submissionCount: number;
  completionRate: number;
  sources: SourceBreakdownEntry[];
  legacyEmbeds?: number;
  /** Empty unless the form saves drafts — see `partialsEnabled`. */
  dropOff: DropOffEntry[];
  /**
   * Whether this form was recording where people stopped. Tells "nobody
   * abandoned it" apart from "we were not watching", which are the same empty
   * list otherwise.
   */
  partialsEnabled: boolean;
  /** The last 14 days, oldest first — the stat cards' trends. */
  daily?: {
    date: string;
    views: number;
    responses: number;
    /** Responses from the top source that day. */
    topSource: number;
    /** Partial responses started that day and never sent. */
    abandoned: number;
  }[];
}

export function getAnalytics(id: string, workspaceId = DEFAULT_WORKSPACE) {
  return request<Analytics>(`${ws(workspaceId)}/${id}/analytics`);
}



export function getPublicForm(id: string) {
  return request<Form>(`/public/forms/${id}`);
}

export function recordView(id: string) {
  return request<void>(`/public/forms/${id}/view`, { method: 'POST' });
}

 
export function savePartial(
  id: string,
  data: Record<string, string>,
  partialKey: string,
  lastFieldId?: string,
  lastFieldIndex?: number,
  attribution?: string
) {
  return request<void>(`/public/forms/${id}/partial`, {
    method: 'PUT',
    body: JSON.stringify({
      ...data,
      _partialKey: partialKey,
      _lastFieldId: lastFieldId,
      _lastFieldIndex: lastFieldIndex,
      _attribution: attribution,
    }),
  });
}

/** The answers behind an edit link, so the form can open on what was sent. */
export function getSubmissionForEdit(id: string, token: string) {
  return request<{ data: Record<string, string>; fileMeta?: Record<string, { bytes: number }> }>(
    `/public/forms/${id}/edit?token=${encodeURIComponent(token)}`
  );
}

/** Replace a respondent's own answers, authorised by the token alone. */
export function updateSubmissionByToken(
  id: string,
  token: string,
  data: Record<string, string>
) {
  return request<{ ok: true }>(`/public/forms/${id}/edit`, {
    method: 'PUT',
    body: JSON.stringify({ ...data, _token: token }),
  });
}

/** Email the respondent a link back to the draft they are part-way through. */
export function emailResumeLink(id: string, partialKey: string, email: string) {
  return request<void>(`/public/forms/${id}/resume`, {
    method: 'POST',
    body: JSON.stringify({ _partialKey: partialKey, email }),
  });
}

/** The answers behind a resume link, so the form reopens where it was left. */
export function getPartialForResume(id: string, token: string) {
  return request<{ data: Record<string, string>; partialKey?: string }>(
    `/public/forms/${id}/resume?token=${encodeURIComponent(token)}`
  );
}

export interface UploadedFile {
  url: string;
  fieldLabel: string;
  submissionId: string;
  submittedAt: string;
}

 
export function listUploadedFiles(id: string, workspaceId = DEFAULT_WORKSPACE) {
  return request<{ files: UploadedFile[] }>(`${ws(workspaceId)}/${id}/files`);
}

export function duplicateForm(id: string, workspaceId = DEFAULT_WORKSPACE) {
  return request<Form>(`${ws(workspaceId)}/${id}/duplicate`, { method: 'POST' });
}

 
export interface FormConfigEnvelope {
  kind: string;
  version: number;
  exportedAt: string;
  form: Record<string, unknown>;
}

export function exportFormConfig(id: string, workspaceId = DEFAULT_WORKSPACE) {
  return request<FormConfigEnvelope>(`${ws(workspaceId)}/${id}/config`);
}

export function importFormConfig(config: unknown, workspaceId = DEFAULT_WORKSPACE) {
  return request<Form>(`${ws(workspaceId)}/import`, {
    method: 'POST',
    body: JSON.stringify({ config }),
  });
}

 
export function submitForm(id: string, data: Record<string, string>) {
  return request<Submission | PaymentRequired>(`/public/forms/${id}/submissions`, {
    method: 'POST',
 
    body: JSON.stringify(data),
  });
}

export function isPaymentRequired(
  result: Submission | PaymentRequired
): result is PaymentRequired {
  return (result as PaymentRequired).paymentRequired === true;
}

 
export function getPaymentStatus(formId: string, orderId: string) {
  return request<{ status: 'complete' | 'pending_payment'; paymentStatus: string }>(
    `/public/forms/${formId}/payments/${orderId}`
  );
}


export function getPaymentSettings(workspaceId = DEFAULT_WORKSPACE) {
  return authedRequest<PaymentSettings>(`/workspaces/${encodeURIComponent(workspaceId)}/settings/payments`);
}

export function listApps(workspaceId = DEFAULT_WORKSPACE) {
  return authedRequest<AppCard[]>(`/workspaces/${encodeURIComponent(workspaceId)}/settings/apps`);
}

 
export function getBookingSlots(formId: string, fieldId: string, from: string, to: string) {
  return request<BookingSlots>(
    `/public/forms/${formId}/booking/${encodeURIComponent(fieldId)}/slots?from=${from}&to=${to}`
  );
}

export function getCalendarStatus(workspaceId = DEFAULT_WORKSPACE) {
  return authedRequest<CalendarStatus>(`/workspaces/${encodeURIComponent(workspaceId)}/settings/calendar`);
}

export function getTelegramSummary(workspaceId = DEFAULT_WORKSPACE) {
  return authedRequest<TelegramSummary>(`/workspaces/${encodeURIComponent(workspaceId)}/settings/telegram`);
}

export function getWhatsAppSummary(workspaceId = DEFAULT_WORKSPACE) {
  return authedRequest<WhatsAppSummary>(`/workspaces/${encodeURIComponent(workspaceId)}/settings/whatsapp`);
}

export function getWebhookApp(workspaceId = DEFAULT_WORKSPACE) {
  return authedRequest<{ enabled: boolean }>(
    `/workspaces/${encodeURIComponent(workspaceId)}/settings/webhook-app`
  );
}

export async function uploadFormFile(
  formId: string,
  file: File,
  accept?: string
): Promise<{ url: string; name: string; bytes: number }> {
  const body = new FormData();
  body.append('file', file);
  // Server-side mirror of the field's own `accept` restriction — a respondent
  // editing the request by hand shouldn't bypass what the field type promises.
  if (accept) body.append('accept', accept);
  const res = await fetch(`${BASE_URL}/public/forms/${formId}/upload`, { method: 'POST', body });
  if (!res.ok) raise(await errorFrom(res));
  return res.json();
}

/** Uploads a theme background image for the editor. Workspace-scoped, unlike respondent uploads. */
export async function uploadBackgroundImage(
  file: File,
  workspaceId = DEFAULT_WORKSPACE
): Promise<{ url: string; name: string }> {
  const body = new FormData();
  body.append('file', file);
  // Workspace-scoped, so it carries the token like every other such call. No
  // Content-Type: the browser sets its own multipart boundary.
  const res = await fetch(`${BASE_URL}${ws(workspaceId)}/backgrounds`, {
    method: 'POST',
    body,
    headers: workspaceToken() ? { authorization: `Bearer ${workspaceToken()}` } : undefined,
  });
  if (!res.ok) raise(await errorFrom(res));
  return res.json();
}
