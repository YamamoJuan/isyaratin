/** How many of the latest answers in a row were right. */
export const currentRun = (results: boolean[]) => results.length - 1 - results.lastIndexOf(false);

export const bestRun = (results: boolean[]) =>
  results.reduce((best, _, i) => Math.max(best, currentRun(results.slice(0, i + 1))), 0);
