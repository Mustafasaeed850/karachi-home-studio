// Talks to the server. What goes wrong comes back as an Error with a sentence to show.
export async function call(url, method = 'GET', body) {
  const reply = await fetch(`/api${url}`, { method, ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) }).catch(() => null)
  if (reply?.status === 204) return null
  const data = await reply?.json().catch(() => null)
  // The design service says why a design can't be, and what would work: { message, fix, fix_label }
  if (!reply?.ok) throw Object.assign(new Error(data?.error ?? 'The server isn’t running. Start it, then try again.'), data?.detail?.message && data.detail)
  return data
}
