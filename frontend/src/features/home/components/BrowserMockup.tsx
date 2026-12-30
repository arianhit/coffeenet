import { useState } from 'react'

const examples = [
  { label: 'Home services', name: 'field & fern', category: 'GARDENS, THOUGHTFULLY GROWN', headline: 'A little more green. A lot more you.', copy: 'Beautiful outdoor spaces, made for everyday living.', action: 'Plan your garden', className: 'garden', mark: '✳' },
  { label: 'Beauty & wellness', name: 'studio lune', category: 'YOUR MOMENT TO RESET', headline: 'Good hair. Great energy.', copy: 'A welcoming space for a style that feels like you.', action: 'Find your appointment', className: 'salon', mark: '✺' },
  { label: 'Local businesses', name: 'the daily crumb', category: 'YOUR NEIGHBOURHOOD BAKERY', headline: 'Slow mornings. Fresh beginnings.', copy: 'Baked with care. Best enjoyed in good company.', action: 'Discover the bakery', className: 'bakery', mark: '◒' },
  { label: 'Takeaways', name: 'the spice spot', category: 'BIG FLAVOUR, CLOSE TO HOME', headline: 'Your favourites. Freshly made.', copy: 'Find your next favourite dish for a night in.', action: 'Explore the menu', className: 'takeaway', mark: '♨' },
  { label: 'Garages', name: 'oak lane motors', category: 'YOUR LOCAL INDEPENDENT GARAGE', headline: 'Good care. More miles.', copy: 'MOTs, servicing and repairs, with friendly advice.', action: 'Book a service', className: 'garage', mark: '⚙' },
  { label: 'Construction', name: 'solid foundations', category: 'LOCAL BUILDERS, PERSONAL SERVICE', headline: 'Your plans. Built right.', copy: 'Extensions, renovations and spaces made for you.', action: 'Request a quote', className: 'construction', mark: '⌂' },
]

export default function BrowserMockup() {
  const [selected, setSelected] = useState(0)
  const example = examples[selected]
  return (
    <div className="showcase">
      <div className="mb-5 flex flex-wrap justify-center gap-2" aria-label="Choose a website concept">
        {examples.map((item, index) => <button type="button" key={item.label} onClick={() => setSelected(index)} aria-pressed={selected === index} className={`preview-tab ${selected === index ? 'is-active' : ''}`}>{item.label}</button>)}
      </div>
      <div className={`concept-browser ${example.className}`}>
        <div className="browser-bar"><span aria-hidden="true">● ● ●</span><span>Made for your business</span><span aria-hidden="true">↗</span></div>
        <div className="concept-nav"><span>{example.name}</span><span>Our story &nbsp; · &nbsp; Get in touch</span></div>
        <div className="concept-content" aria-live="polite">
          <p className="concept-kicker">{example.category}</p>
          <div className="concept-art" aria-hidden="true"><span>{example.mark}</span><i /><b /></div>
          <h2>{example.headline}</h2>
          <p className="concept-copy">{example.copy}</p>
          <span className="concept-button">{example.action} <span aria-hidden="true">↗</span></span>
        </div>
        <div className="concept-bottom"><span>Independent. Local. Here for you.</span><span aria-hidden="true">✳</span></div>
      </div>
      <div className="preview-note"><span className="preview-check" aria-hidden="true">✓</span><div><strong>A great first impression. On every screen.</strong><p>Thoughtful design, with an easy next step.</p></div></div>
      <p className="mt-5 text-center text-xs text-brand-muted">Illustrative website concepts — imagine what yours could look like.</p>
    </div>
  )
}
