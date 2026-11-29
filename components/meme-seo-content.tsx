import type { MemeTemplate } from "@/lib/meme-data"
import { SITE_DOMAIN } from "@/lib/site"

export function MemeSeoContent({ meme }: { meme: MemeTemplate }) {
  const seo = meme.seo
  if (!seo) return null

  return (
    <article className="prose prose-neutral mx-auto mt-16 max-w-3xl rounded-2xl border border-border bg-card p-6 md:p-10 prose-headings:font-display prose-headings:tracking-wide">
      <h2>About {meme.name}</h2>
      <p>{seo.description}</p>

      {seo.origin && (
        <>
          <h3>Where it came from</h3>
          <p>{seo.origin}</p>
        </>
      )}

      <h3>Caption ideas</h3>
      <ul>
        {seo.examples.map((example) => (
          <li key={example}>{example}</li>
        ))}
      </ul>

      <h3>How to make one</h3>
      <ol>
        <li>Open the editor above — default labels are already placed on the image.</li>
        <li>Replace the text with your joke. Toggle ALL CAPS if you want classic meme style.</li>
        <li>Drag captions to fit. Adjust size and outline in the sidebar.</li>
        <li>Hit Download for a PNG with a small {SITE_DOMAIN} credit in the corner, or Copy link to share your version.</li>
      </ol>

      {seo.faqs.length > 0 && (
        <>
          <h3>FAQ</h3>
          <dl className="space-y-4 not-prose">
            {seo.faqs.map((faq) => (
              <div key={faq.q}>
                <dt className="font-semibold text-foreground">{faq.q}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">{faq.a}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </article>
  )
}
