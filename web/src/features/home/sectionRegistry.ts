import type { ComponentType } from 'react'
import type { HomeSection, HomeSectionType } from '@/lib/api/types'
import { BlogPostsSection } from './sections/BlogPostsSection'
import { CollectionListSection } from './sections/CollectionListSection'
import { FaqSection } from './sections/FaqSection'
import { FeaturedCollectionSection } from './sections/FeaturedCollectionSection'
import { HotSpotsSection } from './sections/HotSpotsSection'
import { ImagesWithTextScrollingSection } from './sections/ImagesWithTextScrollingSection'
import { ImageWithTextSection } from './sections/ImageWithTextSection'
import { RevealedImageOnScrollSection } from './sections/RevealedImageOnScrollSection'
import { RichTextSection } from './sections/RichTextSection'
import { ScrollingTextSection } from './sections/ScrollingTextSection'
import { ShopTheLookSection } from './sections/ShopTheLookSection'
import { SlideshowSection } from './sections/SlideshowSection'

export type HomeSectionComponent = ComponentType<{ section: HomeSection }>

export const HOME_SECTION_REGISTRY: Record<HomeSectionType, HomeSectionComponent> = {
  slideshow: SlideshowSection,
  collection_list: CollectionListSection,
  featured_collection: FeaturedCollectionSection,
  image_with_text: ImageWithTextSection,
  scrolling_text: ScrollingTextSection,
  hot_spots: HotSpotsSection,
  shop_the_look: ShopTheLookSection,
  images_with_text_scrolling: ImagesWithTextScrollingSection,
  revealed_image_on_scroll: RevealedImageOnScrollSection,
  blog_posts: BlogPostsSection,
  faq: FaqSection,
  rich_text: RichTextSection,
}

export function getHomeSectionComponent(
  type: string,
): HomeSectionComponent | null {
  if (Object.prototype.hasOwnProperty.call(HOME_SECTION_REGISTRY, type)) {
    return HOME_SECTION_REGISTRY[type as HomeSectionType]
  }
  return null
}
