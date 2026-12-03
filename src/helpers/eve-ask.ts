import { EVE_QUICK_PROMPTS, GAP_ANALYSIS_PREFIX } from './eve-prompts';

const QUESTION = /^(?:what|which|who|when|where|why|how|is|are|does|do|did|can|could|has|have|tell|show)\b|\?\s*$/i;
const MAX_HEADING = 80;
// "Why Klea is right for " comes first, so a typed role gets less room before it's named instead.
const MAX_ROLE = 60;

export const promptById = (id: string) => EVE_QUICK_PROMPTS.find((prompt) => prompt.id === id)?.query ?? '';

const clip = (text: string) =>
  text.length > MAX_HEADING ? `${text.slice(0, MAX_HEADING - 1).trimEnd()}…` : text;

/** Finishing the sentence asks for a fit; a real question is asked as it stands. */
export const buildAsk = (text: string) => {
  const typed = text.trim();
  if (QUESTION.test(typed)) return { heading: clip(typed.charAt(0).toUpperCase() + typed.slice(1)), query: typed };
  return {
    // The whole ask is still in the field above; the heading only has to name it.
    heading:
      typed.length <= MAX_ROLE ? `Why Klea is right for ${typed}` : 'Why Klea is right for the role you described',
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
    return role.length <= MAX_ROLE && !role.includes('\n')
      ? `Why Klea is right for ${role}`
      : 'Why Klea is right for the role you pasted';
  }
  if (question === promptById('recent')) return 'Klea’s latest work';
  return clip(question);
};
