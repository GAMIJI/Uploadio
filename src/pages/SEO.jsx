import React from 'react';
import { Helmet } from 'react-helmet-async';
import {
  SITE_URL,
  DEFAULT_OG_IMAGE,
  normalizeCanonicalUrl,
  generateWebApplicationSchema,
} from '../seo/schemas';

const SEO = ({
  title = 'Uploadio | Free AI Passport Photo Maker & Image Tools',
  description = 'Create official passport photos, remove backgrounds, edit, resize, and compress images under 50 KB in seconds — 100% free in your browser.',
  image = DEFAULT_OG_IMAGE,
  url = SITE_URL,
  type = 'website',
  author = 'Uploadio',
  robots = 'index, follow',
  structuredData = null,
}) => {
  const canonicalUrl = normalizeCanonicalUrl(url);

  const schemaBlocks = structuredData
    ? Array.isArray(structuredData)
      ? structuredData
      : [structuredData]
    : [generateWebApplicationSchema('Uploadio', canonicalUrl, description)];

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="author" content={author} />
      <meta name="robots" content={robots} />
      <link rel="canonical" href={canonicalUrl} />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:site_name" content="Uploadio" />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={canonicalUrl} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:creator" content="@uploadio" />

      {/* Mobile Web App */}
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      <meta name="format-detection" content="telephone=no" />

      {/* Structured Data JSON-LD */}
      {schemaBlocks.map((schema, index) => (
        <script key={`ld-json-${index}`} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
};

export default SEO;
