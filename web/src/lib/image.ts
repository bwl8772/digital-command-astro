import { getSanityClient } from './sanity-client'
import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url'

export function urlFor(source: SanityImageSource) {
  return createImageUrlBuilder(getSanityClient()).image(source)
}
