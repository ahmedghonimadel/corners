<?php

declare(strict_types=1);

namespace App\Enums;

enum HomeSectionType: string
{
    case Slideshow = 'slideshow';
    case CollectionList = 'collection_list';
    case FeaturedCollection = 'featured_collection';
    case ImageWithText = 'image_with_text';
    case ScrollingText = 'scrolling_text';
    case HotSpots = 'hot_spots';
    case ShopTheLook = 'shop_the_look';
    case ImagesWithTextScrolling = 'images_with_text_scrolling';
    case RevealedImageOnScroll = 'revealed_image_on_scroll';
    case BlogPosts = 'blog_posts';
    case Faq = 'faq';
    case RichText = 'rich_text';
}
