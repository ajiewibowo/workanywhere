/**
 * Simple delay utility for async operations
 * @param ms - Milliseconds to wait
 * @returns Promise that resolves after the specified delay
 */
export const wait = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};
