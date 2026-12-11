import assert from 'node:assert/strict'
import { videoEmbedUrl } from '../src/lib/video-url.ts'

const token = '0123456789abcdef0123456789abcdef'
assert.equal(videoEmbedUrl(`https://player.restream.io/?token=${token}&autoplay=1`), `https://player.restream.io/?token=${token}`)
assert.equal(videoEmbedUrl(`http://player.restream.io/?token=${token}`), null)
assert.equal(videoEmbedUrl(`https://player.restream.io/unrelated?token=${token}`), null)
assert.equal(videoEmbedUrl('https://player.restream.io/?token=not-valid'), null)
assert.equal(videoEmbedUrl(`https://player.restream.io.example.com/?token=${token}`), null)
assert.equal(videoEmbedUrl('https://youtu.be/GLyep4ZgBuw'), 'https://www.youtube.com/embed/GLyep4ZgBuw')
assert.equal(videoEmbedUrl('https://vimeo.com/123456'), 'https://player.vimeo.com/video/123456')
console.log('Video embeds accept recognized player URLs and reject untrusted Restream destinations.')
