/**
 * Structured data for search engines: one <script type="application/ld+json">
 * per item, rendered on the server. `data` is one object or a list of them
 * (built in lib/seo.js).
 */
export default function JsonLd({ data }) {
  return [].concat(data).map((item, i) => (
    <script
      key={i}
      type="application/ld+json"
      // "<" is escaped so text inside the data can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }}
    />
  ));
}
