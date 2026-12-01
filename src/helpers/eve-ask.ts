import { EVE_QUICK_PROMPTS, GAP_ANALYSIS_PREFIX } from './eve-prompts';

const QUESTION = /^(?:what|which|who|when|where|why|how|is|are|does|do|did|can|could|has|have|tell|show)\b|\?\s*$/i;
const MAX_HEADING = 80;

export const promptById = (id: string) => EVE_QUICK_PROMPTS.find((prompt) => prompt.id === id)?.query ?? '';

/** Finishing the sentence asks for a fit; a real question is asked as it stands. */
export const buildAsk = (text: string) => {
  const typed = text.trim();
  if (QUESTION.test(typed)) return { heading: typed, query: typed };
  return {
    heading: `Why Klea is right for ${typed}`,
    query: `${GAP_ANALYSIS_PREFIX}\n\n${typed}`,
  };
};

export const buildRoleAsk = (description: string) => ({
  heading: 'Why Klea is right for the role you pasted',
  query: `${GAP_ANALYSIS_PREFIX}\n\n${description.trim()}`,
});

/** The heading for a question found in saved history. */
export const describeQuestion = (question: string) => {
  if (question.startsWith(GAP_ANALYSIS_PREFIX)) {
    const role = question.slice(GAP_ANALYSIS_PREFIX.length).trim();
    return role.length <= MAX_HEADING && !role.includes('\n')
      ? `Why Klea is right for ${role}`
      : 'Why Klea is right for the role you pasted';
  }
  if (question === promptById('recent')) return 'Klea’s latest work';
  return question.length > MAX_HEADING ? `${question.slice(0, MAX_HEADING - 1).trimEnd()}…` : question;
};
