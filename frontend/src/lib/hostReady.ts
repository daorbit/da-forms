import { IS_EMBEDDED } from './bootParams';

const READY = 'quantalog:frame-ready';
const SETTLE_MS = 150;
const NO_REQUEST_MS = 2500;

const embedded = IS_EMBEDDED && window.parent !== window;
let inflight = 0;
let started = 0;
let announced = false;
let timer: ReturnType<typeof setTimeout> | undefined;

function announce() {
  if (announced) return;
  announced = true;
  clearTimeout(timer);
  window.parent.postMessage({ type: READY }, '*');
}

function afterPaint() {
  requestAnimationFrame(() => requestAnimationFrame(announce));
}

function settle() {
  if (announced || inflight > 0) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (inflight === 0) afterPaint();
  }, SETTLE_MS);
}

export function beginHostRequest() {
  if (!embedded || announced) return;
  inflight += 1;
  started += 1;
  clearTimeout(timer);
}

export function endHostRequest() {
  if (!embedded || announced) return;
  inflight = Math.max(0, inflight - 1);
  settle();
}

export function trackHostRequest<T>(work: () => Promise<T>): Promise<T> {
  beginHostRequest();
  return work().finally(endHostRequest);
}

export function startHostReady() {
  if (!embedded) return;
  timer = setTimeout(() => {
    if (started === 0) afterPaint();
  }, NO_REQUEST_MS);
}
