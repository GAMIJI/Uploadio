export const SITE_URL = 'https://uploadio.in';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.jpg`;

export const normalizeCanonicalUrl = (urlOrPath) => {
  if (!urlOrPath) return SITE_URL;
  if (urlOrPath.startsWith('http://') || urlOrPath.startsWith('https://')) {
    return urlOrPath.replace(/^https?:\/\/(www\.)?uploadio\.(in|com|ai)/i, SITE_URL);
  }
  const cleanPath = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  return cleanPath === '/' ? SITE_URL : `${SITE_URL}${cleanPath}`;
};

export const generateOrganizationSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Uploadio',
  url: SITE_URL,
  logo: `${SITE_URL}/favicon.svg`,
  sameAs: [
    'https://twitter.com/uploadio',
    'https://github.com/uploadio',
  ],
});

export const generateWebsiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Uploadio',
  url: SITE_URL,
});

export const generateWebApplicationSchema = (appName, appUrl, description) => ({
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: appName,
  url: normalizeCanonicalUrl(appUrl),
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'All',
  browserRequirements: 'Modern browser required',
  description,
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
});

export const generateBreadcrumbSchema = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: normalizeCanonicalUrl(item.url),
  })),
});

export const generateFAQSchema = (faqs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: faq.answer,
    },
  })),
});

export const generateArticleSchema = (post) => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: post.title,
  image: post.imgUrl ? [post.imgUrl] : [DEFAULT_OG_IMAGE],
  datePublished: post.date,
  author: {
    '@type': 'Organization',
    name: 'Uploadio',
    url: SITE_URL,
  },
  publisher: {
    '@type': 'Organization',
    name: 'Uploadio',
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/favicon.svg`,
    },
  },
  mainEntityOfPage: normalizeCanonicalUrl(`/blog/${post.slug}`),
});
