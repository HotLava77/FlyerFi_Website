export interface RetryOptions {
  retries?: number;
  delayMs?: number;
  backoff?: number;
}

export async function retry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const retries = options.retries ?? 2;
  const delayMs = options.delayMs ?? 400;
  const backoff = options.backoff ?? 2;

  let attempt = 0;
  let delay = delayMs;

  for (;;) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= retries) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay *= backoff;
      attempt += 1;
    }
  }
}
