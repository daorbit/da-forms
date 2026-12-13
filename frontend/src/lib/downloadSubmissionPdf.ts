import type { FormField, Submission } from '@/types';
import { notify } from './notify';

export async function downloadSubmissionPdf(formTitle: string, columns: FormField[], submission: Submission) {
  try {
    const { downloadSubmissionPdf: download } = await import('./submissionPdf');
    download(formTitle, columns, submission);
  } catch {
    notify.error('Could not create the PDF. Try again.');
  }
}
