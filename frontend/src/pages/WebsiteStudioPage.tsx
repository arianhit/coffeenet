import { useLanguage } from '../i18n/LanguageProvider'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import Container from '../components/ui/Container'
import BusinessPreview from '../features/studio/BusinessPreview'
import QuoteRequest from '../features/studio/QuoteRequest'
import { initialBusiness, type Business } from '../features/studio/model'
import { downloadBrochure } from '../features/studio/api'

const stages = ['Your business', 'Your look', 'Your preview']

export default function WebsiteStudioPage() {
  const { t, language } = useLanguage();
  const [step, setStep] = useState(0)
  const [business, setBusiness] = useState<Business>(initialBusiness)
  const [view, setView] = useState<'website' | 'brochure'>('website')
  const [mobile, setMobile] = useState(false)
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'loading' | 'saved' | 'error'>('idle')
  const [pdfError, setPdfError] = useState('')
  const downloading = useRef(false)
  const [formError, setFormError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(step)
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    if (previousStep.current !== step) heading.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
    previousStep.current = step
  }, [step])

  function update(field: keyof Business, value: string) { setBusiness(current => ({ ...current, [field]: value })); setFormError(''); setPdfStatus('idle') }
  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const services = business.services.split('\n').map(value => value.trim()).filter(Boolean)
    if (step === 0 && (services.length > 6 || services.some(value => value.length > 80))) {
      setFormError('Add up to 6 services, with no more than 80 characters per line.')
      const input = event.currentTarget.querySelector<HTMLTextAreaElement>('#business-services')
      input?.closest('details')?.setAttribute('open', '')
      input?.focus()
      return
    }
    setStep(current => current + 1)
  }
  async function saveBrochure() {
    if (downloading.current) return
    downloading.current = true
    setPdfStatus('loading')
    try { await downloadBrochure(business, language); setPdfStatus('saved') }
    catch (error) { setPdfStatus('error'); setPdfError(error instanceof Error ? error.message : 'Please try again.') }
    finally { downloading.current = false }
  }

  return <>
    <section className="studio-page py-12 sm:py-16">
      <Container>
        <div className="studio-intro text-center"><p className="eyebrow text-brand-orange">{t("A little inspiration. A real next step.")}</p><h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{t("See your business.")}<br /><span className="hero-emphasis">{t("Imagine the possibilities.")}</span></h1><p className="mx-auto mt-5 max-w-xl leading-7 text-brand-muted">{t("Explore a website as one possible solution for your business. Create a free draft concept and matching brochure from your details. This tool does not publish a website or assess your business operations.")}</p><p className="mt-4 text-sm font-semibold">{t("No account. No payment. Just your ideas.")}</p></div>
        <ol className="studio-steps" aria-label={t("Create your business concept")}>{stages.map((stage, index) => <li key={stage} aria-current={index === step ? 'step' : undefined} className={index <= step ? 'is-current' : ''}><span>{t(index < step ? '✓' : index + 1)}</span>{t(stage)}</li>)}</ol>
        {step < 2 ? <form onSubmit={next} className="studio-form card mx-auto max-w-2xl p-6 sm:p-9">
          <p className="text-xs font-semibold text-brand-muted">{t("STEP ")}{step + 1}{t(" OF 3 · ")}{t(step === 0 ? 'ABOUT A MINUTE' : 'MAKE IT YOURS')}</p>
          <h2 ref={heading} tabIndex={-1} className="mt-3 text-2xl font-semibold outline-none">{t(step === 0 ? 'Tell us a little about your business.' : 'What feels like you?')}</h2>
          <p className="mt-3 text-sm leading-6 text-brand-muted">{t(step === 0 ? 'Plain English is perfect. We’ll turn these details into a first design.' : 'Choose a starting point. You can change your mind after seeing the preview.')}</p>
          {step === 0 ? <div className="mt-6 space-y-5">
            <label className="studio-label" htmlFor="business-name">{t("Business name")}<input id="business-name" className="review-input" autoComplete="organization" required pattern=".*\S.*" maxLength={80} value={business.name} onChange={event => update('name', event.target.value)} placeholder={t("e.g. The Corner Café")} /></label>
            <label className="studio-label" htmlFor="business-industry">{t("Type of business")}<input id="business-industry" className="review-input" required pattern=".*\S.*" maxLength={60} list="business-types" value={business.industry} onChange={event => update('industry', event.target.value)} placeholder={t("Choose or type your own")} /><datalist id="business-types">{['Café & bakery', 'Trades & home services', 'Salon & beauty', 'Shop & retail', 'Restaurant & takeaway', 'Garage & automotive', 'Professional services'].map(value => <option key={value} value={t(value)} />)}</datalist></label>
            <label className="studio-label" htmlFor="business-offer">{t("What do you offer?")}<textarea id="business-offer" className="review-input" required rows={3} maxLength={450} value={business.offer} onChange={event => { update('offer', event.target.value); event.target.setCustomValidity(event.target.value.trim() ? '' : 'Tell us what your business offers.') }} placeholder={t("e.g. Freshly baked cakes and speciality coffee in a cosy neighbourhood café.")} /><span className="studio-hint">{t("This becomes your introduction. Mention what makes you different.")}</span></label>
            <label className="studio-label" htmlFor="business-location">{t("Town or area ")}<span className="studio-optional">{t("(optional)")}</span><input id="business-location" className="review-input" autoComplete="address-level2" maxLength={80} value={business.location} onChange={event => update('location', event.target.value)} placeholder={t("e.g. Rotherham")} /></label>
            <details className="studio-details"><summary>{t("Add services and public contact details ")}<span className="studio-optional">{t("(optional)")}</span></summary><div className="mt-5 space-y-5"><label className="studio-label" htmlFor="business-services">{t("Your main services")}<textarea id="business-services" className="review-input" rows={3} maxLength={360} value={business.services} onChange={event => update('services', event.target.value)} placeholder={t('Coffee & tea\nFreshly baked cakes\nCelebration cake orders')} /><span className="studio-hint">{t("One per line. These appear on both designs.")}</span></label><label className="studio-label" htmlFor="business-contact">{t("Contact details for customers")}<textarea id="business-contact" className="review-input" rows={2} maxLength={200} value={business.contact} onChange={event => update('contact', event.target.value)} placeholder={t("Your public email, phone number or address")} /><span className="studio-hint">{t("These will appear on your website and brochure.")}</span></label></div></details>
          </div> : <div className="mt-7 space-y-7">
            <fieldset><legend className="studio-label">{t("Choose a style")}</legend><div className="studio-choices">{(['clean', 'bold', 'elegant'] as const).map(style => <label key={style} className={`studio-choice choice-${style} ${business.style === style ? 'selected' : ''}`}><input type="radio" name="style" value={style} checked={business.style === style} onChange={() => update('style', style)} /><span className="style-sample" aria-hidden="true">{t("Aa")}</span><strong>{t(style[0].toUpperCase() + style.slice(1))}</strong><small>{t({ clean: 'Simple & welcoming', bold: 'Confident & expressive', elegant: 'Refined & timeless' }[style])}</small></label>)}</div></fieldset>
            <fieldset><legend className="studio-label">{t("Pick a colour palette")}</legend><div className="studio-palettes">{(['forest', 'ocean', 'clay'] as const).map(colour => <label className={`studio-palette palette-${colour}`} key={colour}><input type="radio" name="colour" checked={business.colour === colour} onChange={() => update('colour', colour)} /><span aria-hidden="true" />{t(colour[0].toUpperCase() + colour.slice(1))}</label>)}</div></fieldset>
            <button type="button" className="text-sm font-semibold text-brand-orange underline underline-offset-4" onClick={() => { update('style', 'clean'); update('colour', 'forest') }}>{t("Choose for me — use Clean & Forest")}</button>
            <p className="rounded-xl bg-brand-soft p-4 text-sm leading-6 text-brand-muted">{t("Your first concept uses typography and colour, so there’s no need to find a logo or photos. We can add those when refining your website together.")}</p>
          </div>}
          {formError && <p role="alert" className="mt-4 text-sm text-brand-orange-dark">{formError}</p>}
          <div className="mt-8 flex gap-3">{step > 0 && <button type="button" className="studio-secondary" onClick={() => setStep(0)}>{t("Back")}</button>}<button className="studio-primary flex-1">{t(step === 0 ? 'Next: choose your look →' : 'Create my free preview →')}</button></div>
          <p className="mt-4 text-center text-xs leading-5 text-brand-muted">{t("No account needed. Your draft stays in this tab. Details are sent when you download a PDF or request a quote.")}</p>
        </form> : <div>
          <div className="studio-result-heading"><div><h2 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">{t("Your first look is ready.")}</h2><p className="mt-2 text-sm text-brand-muted">{t("A design concept based on your words. Review the details before sharing.")}</p></div><div className="flex flex-wrap gap-3"><button className="studio-secondary" onClick={() => setStep(0)}>{t("Edit details & style")}</button><a className="studio-primary" href="#studio-quote">{t("Finish my website →")}</a></div></div>
          <div className="studio-toolbar"><div className="studio-toggle" role="group" aria-label={t("Preview type")}><button aria-pressed={view === 'website'} onClick={() => setView('website')}>{t("Website")}</button><button aria-pressed={view === 'brochure'} onClick={() => setView('brochure')}>{t("Brochure")}</button></div>{view === 'website' ? <div className="studio-toggle" role="group" aria-label={t("Website preview size")}><button aria-pressed={!mobile} onClick={() => setMobile(false)}>{t("Desktop")}</button><button aria-pressed={mobile} onClick={() => setMobile(true)}>{t("Mobile")}</button></div> : <button className="studio-secondary" disabled={pdfStatus === 'loading'} onClick={saveBrochure}>{t(pdfStatus === 'loading' ? 'Preparing your PDF…' : 'Download brochure PDF ↓')}</button>}</div>
          <div className="studio-preview-stage"><div className={`studio-preview-frame ${view === 'website' && mobile ? 'is-mobile' : ''} ${view === 'brochure' ? 'is-brochure' : ''}`}><div className="studio-browser-bar"><span aria-hidden="true">● ● ●</span><span>{t(view === 'website' ? 'Your website concept' : 'Your marketing brochure')}</span><span>{t("Draft")}</span></div><BusinessPreview business={business} brochure={view === 'brochure'} /></div></div>
          <p className="mt-4 text-center text-sm text-brand-muted">{t(view === 'website' ? 'This is a preview. We’ll agree the final content and features before launch.' : 'Your PDF uses the same details and colours, with a layout adapted for A4 paper.')}</p>
          {pdfStatus === 'error' && <p role="alert" className="mt-4 text-center text-brand-orange-dark">{t("Couldn’t download your brochure. ")}{pdfError}</p>}
          {pdfStatus === 'saved' && <p role="status" className="mt-4 text-center text-sm">{t("Your brochure download is ready. Check your browser’s downloads.")}</p>}
          <QuoteRequest business={business} />
          <div className="mt-7 text-center"><button className="studio-secondary" disabled={pdfStatus === 'loading'} onClick={saveBrochure}>{t(pdfStatus === 'loading' ? 'Preparing your PDF…' : 'Download my marketing brochure PDF')}</button><p className="mt-3 text-xs text-brand-muted">{t("Free to download. No quote request required. PDF details are processed without being saved.")}</p></div>
        </div>}
      </Container>
    </section>
  </>
}
