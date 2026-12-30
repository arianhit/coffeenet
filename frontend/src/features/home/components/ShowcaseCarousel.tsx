import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { showcases } from '../../../data/showcases'

const slides = [showcases[1], showcases[2], showcases[0], ...showcases.slice(3)]
export default function ShowcaseCarousel() {
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setReduced(media.matches)
    const visibility = () => setHidden(document.hidden)
    change()
    visibility()
    media.addEventListener('change', change)
    document.addEventListener('visibilitychange', visibility)
    return () => { media.removeEventListener('change', change); document.removeEventListener('visibilitychange', visibility) }
  }, [])
  useEffect(() => {
    if (hovered || focused || reduced || hidden) return
    const timer = window.setInterval(() => setIndex(value => (value + 1) % slides.length), 4000)
    return () => clearInterval(timer)
  }, [hovered, focused, reduced, hidden, index])
  const slide = slides[index]
  return <section className="showcase-carousel" aria-label="Business website previews" aria-roledescription="carousel" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
    <Link className="showcase-slide" to={slide.route} reloadDocument={slide.design === 'painting'} aria-label={`Explore ${slide.name} website`}><img key={slide.design} src={slide.image} alt={slide.alt} fetchPriority="high" /><div className="showcase-caption"><p>{slide.type}</p><h2>{slide.name} <span aria-hidden="true">↗</span></h2><span>Step inside the website</span></div></Link>
    <div className="showcase-controls"><div className="showcase-arrows"><button aria-label="Previous business" onClick={() => setIndex((index + slides.length - 1) % slides.length)}>←</button><button aria-label="Next business" onClick={() => setIndex((index + 1) % slides.length)}>→</button></div><span>{String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</span></div>
    <div className="showcase-dots">{slides.map((item, i) => <button key={item.design} aria-label={`Show ${item.name}`} aria-pressed={index === i} onClick={() => setIndex(i)} />)}</div>
    <p className="mt-4 text-sm text-brand-muted">Different businesses. Distinct websites. Find your kind of inspiration.</p>
  </section>
}
