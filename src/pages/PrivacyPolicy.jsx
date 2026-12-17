import React from 'react'
import SEO from './SEO'
import { generateBreadcrumbSchema } from '../seo/schemas'

const PrivacyPolicy = () => {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Privacy Policy', url: '/privacy-policy' },
  ])

  return (
    <>
      <SEO
        title="Privacy Policy - Uploadio"
        description="Read our privacy policy to understand how we protect your data and process photos privately inside your browser on Uploadio."
        url="/privacy-policy"
        structuredData={breadcrumbSchema}
      />

      <div className="container mx-auto px-4 py-20">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
              Privacy Policy
            </h1>
            <p className="text-gray-600">Last updated: December 2024</p>
          </div>

          <div className="prose prose-lg max-w-none">
            <div className="bg-white rounded-xl shadow-lg p-8 space-y-6">
              <section>
                <h2 className="text-2xl font-bold mb-4">1. Information We Process</h2>
                <p>Uploadio runs image processing tools directly inside your own web browser (client-side via HTML5 Canvas and WebAssembly). We do not upload your photos to remote servers for storage:</p>
                <ul className="list-disc pl-6 mt-2 space-y-2">
                  <li>Photos and signatures selected in our tools stay strictly in your device memory.</li>
                  <li>Basic aggregated usage analytics (page views and anonymous feature events) help us improve tool speed.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">2. Zero Server Photo Storage</h2>
                <p>Because processing occurs locally in your browser, your passport photos, selfies, and documents are never transmitted to or saved on Uploadio servers. Refreshing or closing the tab clears your temporary workspace automatically.</p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">4. Data Security</h2>
                <p>We implement industry-standard security measures to protect your data, including encryption in transit and at rest. However, no method of transmission over the Internet is 100% secure.</p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">5. Cookies</h2>
                <p>We use cookies to enhance your experience, analyze site traffic, and personalize content. You can control cookie settings through your browser preferences.</p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">6. Third-Party Services</h2>
                <p>We may use third-party services for analytics and performance monitoring. These services have their own privacy policies and data handling practices.</p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">7. Your Rights</h2>
                <p>Depending on your location, you may have rights including:</p>
                <ul className="list-disc pl-6 mt-2 space-y-2">
                  <li>Access to your personal data</li>
                  <li>Correction of inaccurate data</li>
                  <li>Deletion of your data</li>
                  <li>Opt-out of data collection</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">8. Children's Privacy</h2>
                <p>Our service is not intended for children under 13. We do not knowingly collect personal information from children under 13.</p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">9. Changes to This Policy</h2>
                <p>We may update this privacy policy from time to time. We will notify you of any changes by posting the new policy on this page.</p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">10. Contact Us</h2>
                <p>If you have questions about this privacy policy, please contact us at:</p>
                <p className="mt-2">Email: privacy@uploadio.in</p>
              </section>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default PrivacyPolicy