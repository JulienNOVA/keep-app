export function handleError(error, showToast) {
  console.error('[KEEP]', error);
  const message = error?.name === 'QuotaExceededError'
    ? 'Storage quota exceeded.'
    : (error?.message || 'Unexpected error.');
  if (showToast) showToast(message);
}
