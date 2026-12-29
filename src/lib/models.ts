/** OpenAI models that can check comments. Used on the server and in the admin panel. */
export const MODELS = [
  ['gpt-6-luna', 'GPT-6 Luna (cheapest, fine for comments)'],
  ['gpt-6.1-terra', 'GPT-6.1 Terra (about ten times the price)'],
  ['gpt-6.2-sol', 'GPT-6.2 Sol (best judgement, about twenty times the price)'],
] as const;
