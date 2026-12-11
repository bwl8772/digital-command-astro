export function videoEmbedUrl(value: string | null | undefined): string | null {
  try {
    const url = new URL(value || '')
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    const parts = url.pathname.split('/').filter(Boolean)
    if (host === 'player.restream.io' && url.protocol === 'https:' && parts.length === 0) {
      const token = url.searchParams.get('token')
      return token && /^[a-f0-9]{32}$/i.test(token) ? `https://player.restream.io/?token=${token}` : null
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com' || host === 'youtu.be') {
      const id = host === 'youtu.be' ? parts[0] : ['embed', 'shorts', 'live'].includes(parts[0]) ? parts[1] : url.searchParams.get('v')
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube.com/embed/${id}` : null
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = parts[0] === 'video' ? parts[1] : parts[0]
      if (!id || !/^\d+$/.test(id)) return null
      const hash = url.searchParams.get('h') || (host === 'vimeo.com' ? parts[1] : null)
      return `https://player.vimeo.com/video/${id}${hash && /^[a-z0-9]+$/i.test(hash) ? `?h=${hash}` : ''}`
    }
    return null
  } catch {
    return null
  }
}
