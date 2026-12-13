import type { Types } from 'mongoose';
import { FormModel } from '../models/form.model.js';
import { SubmissionModel } from '../models/submission.model.js';
import { NOT_TRACKED } from '../lib/attribution.js';
import { contactFields, contactOf } from './campaignLeads.service.js';

const MAX_FORMS = 200;
const MAX_ROWS = 20_000;
const MAX_EMAILS = 5_000;
const MAX_DAYS = 400;
const DAY_MS = 86_400_000;
const NO_PAGE = '';

export interface RevenueSource {
  channel: string;
  campaign: string;
  page: string;
}

interface PaidAmount {
  currency: string;
  amount: number;
  count: number;
}

interface SourceGroup extends RevenueSource {
  leads: number;
  won: number;
  paid: PaidAmount[];
}

interface SubmissionRow {
  createdAt?: Date;
  sourceUrl?: string;
  stage?: string;
  attribution?: { channel?: string; campaign?: string; landingUrl?: string };
  payment?: { status?: string; amount?: number; currency?: string; paidAt?: Date };
  data?: Record<string, unknown>;
}

export function revenueWindow(since: unknown, until: unknown) {
  const start = new Date(String(since ?? ''));
  const end = new Date(String(until ?? ''));
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  if (end <= start || end.getTime() - start.getTime() > MAX_DAYS * DAY_MS) return null;
  return { start, end };
}

function pageOf(url?: string) {
  if (!url) return NO_PAGE;
  try {
    const path = new URL(url).pathname.replace(/\/+$/, '');
    return path || '/';
  } catch {
    return NO_PAGE;
  }
}

function sourceOf(row: SubmissionRow): RevenueSource {
  return {
    channel: row.attribution?.channel || NOT_TRACKED,
    campaign: row.attribution?.campaign ?? '',
    page: pageOf(row.attribution?.landingUrl || row.sourceUrl),
  };
}

function keyOf(source: RevenueSource) {
  return `${source.channel}\u0000${source.campaign}\u0000${source.page}`;
}

function addPaid(group: SourceGroup, currency: string, amount: number) {
  const existing = group.paid.find((entry) => entry.currency === currency);
  if (existing) {
    existing.amount += amount;
    existing.count += 1;
  } else {
    group.paid.push({ currency, amount, count: 1 });
  }
}

function within(date: Date | undefined, start: Date, end: Date) {
  return !!date && date >= start && date < end;
}

function cleanEmails(emails: unknown) {
  if (!Array.isArray(emails)) return [];
  const unique = new Set(
    emails.map((value) => String(value ?? '').trim().toLowerCase()).filter((value) => value.includes('@'))
  );
  return [...unique].slice(0, MAX_EMAILS);
}

async function sourceGroups(formIds: Types.ObjectId[], start: Date, end: Date) {
  const rows = await SubmissionModel.find({
    formId: { $in: formIds },
    status: 'complete',
    $or: [{ createdAt: { $gte: start, $lt: end } }, { 'payment.paidAt': { $gte: start, $lt: end } }],
  })
    .select('createdAt sourceUrl stage attribution.channel attribution.campaign attribution.landingUrl payment')
    .limit(MAX_ROWS)
    .lean<SubmissionRow[]>();

  const groups = new Map<string, SourceGroup>();
  for (const row of rows) {
    const source = sourceOf(row);
    const key = keyOf(source);
    const group = groups.get(key) ?? { ...source, leads: 0, won: 0, paid: [] };
    groups.set(key, group);
    if (within(row.createdAt, start, end)) {
      group.leads += 1;
      if (row.stage === 'won') group.won += 1;
    }
    const payment = row.payment;
    if (payment?.status === 'paid' && payment.currency && within(payment.paidAt, start, end)) {
      addPaid(group, payment.currency.toUpperCase(), payment.amount ?? 0);
    }
  }
  return { groups: [...groups.values()], truncated: rows.length >= MAX_ROWS };
}

async function firstTouches(forms: { _id: Types.ObjectId; fields?: Parameters<typeof contactFields>[0] }[], emails: string[]) {
  const touches = new Map<string, RevenueSource & { at: number }>();
  if (!emails.length) return touches;

  await Promise.all(
    forms.map(async (form) => {
      const fields = contactFields(form.fields ?? []);
      if (!fields.emailIds.length) return;
      const rows = await SubmissionModel.find({
        formId: form._id,
        status: 'complete',
        $or: fields.emailIds.map((id) => ({ [`data.${id}`]: { $in: emails } })),
      })
        .select(['createdAt', 'sourceUrl', 'attribution.channel', 'attribution.campaign', 'attribution.landingUrl', ...fields.emailIds.map((id) => `data.${id}`)].join(' '))
        .limit(MAX_EMAILS)
        .lean<SubmissionRow[]>();

      for (const row of rows) {
        const email = contactOf(row.data ?? {}, fields).email;
        if (!email) continue;
        const at = row.createdAt ? new Date(row.createdAt).getTime() : Number.MAX_SAFE_INTEGER;
        const known = touches.get(email);
        if (!known || at < known.at) touches.set(email, { ...sourceOf(row), at });
      }
    })
  );
  return touches;
}

export async function revenueAttribution(workspaceId: string, start: Date, end: Date, emails: unknown) {
  const forms = await FormModel.find({ workspaceId }).select('fields').limit(MAX_FORMS).lean();
  const wanted = cleanEmails(emails);
  const [{ groups, truncated }, touches] = await Promise.all([
    sourceGroups(forms.map((form) => form._id), start, end),
    firstTouches(forms, wanted),
  ]);

  const firstTouch: Record<string, RevenueSource> = {};
  for (const [email, { channel, campaign, page }] of touches) firstTouch[email] = { channel, campaign, page };

  return { groups, firstTouch, truncated };
}
