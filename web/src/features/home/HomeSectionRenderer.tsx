import { createElement } from 'react'
import type { HomeSection } from '@/lib/api/types'
import { getHomeSectionComponent } from './sectionRegistry'

export function HomeSectionRenderer({ section }: { section: HomeSection }) {
  const Component = getHomeSectionComponent(section.type)
  if (!Component) return null
  return createElement(Component, { section })
}
