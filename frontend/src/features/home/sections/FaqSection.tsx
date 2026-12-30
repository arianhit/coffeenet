import { useLanguage } from '../../../i18n/LanguageProvider'
import Container from '../../../components/ui/Container'
import SectionHeading from '../../../components/ui/SectionHeading'

const questions = [
  ['How do we get started?', 'Book a free business improvement conversation. Tell us what takes too long, costs too much or gets missed. We start by understanding how your business works, then discuss whether an assessment or practical project would help.'],
  ['What does it cost?', 'The initial conversation and visit are free. Our introductory starting prices are £99 for a fixed assessment with a practical improvement plan, £199 for a tailored implementation project and £29 per month for optional support. We agree the scope and total price before paid work begins; you do not need an ongoing subscription.'],
  ['Can you help my type of business?', 'We welcome businesses in any industry. The industries and example websites shown here are starting points for a conversation. We look at how your own business operates and discuss practical improvements that fit your needs.'],
  ['What happens during a business visit?', 'We talk about your priorities, walk through the way your business operates and listen to the people doing the work. We agree what to look at with you, and discuss possible next steps afterwards.'],
  ['Is the business visit free?', 'Yes. Your initial business visit is free and comes with no obligation. We listen, look at how your business works and discuss possible next steps. Any detailed assessment, implementation or ongoing support is scoped and priced separately before paid work starts.'],
  ['Do I need to know what needs fixing?', 'No. Tell us what feels slow, repetitive or frustrating. Seeing your workplace and understanding your current processes helps us work out where an improvement could make a difference.'],
  ['Will you always recommend new technology?', 'We start with the problem. A clearer handover or simpler process may be enough. When technology would help, we can consider automation, AI, websites or tools that work with what you already use.'],
  ['Where do you visit?', 'Our initial focus is South Yorkshire, including Sheffield, Rotherham, Barnsley and Doncaster. Share your town or postcode when you contact us so we can confirm whether a visit is practical.'],
  ['How will you handle business information?', 'We agree what information is needed and who can access it before an assessment. You do not need to send passwords, customer records or sensitive business documents with your initial enquiry. Our privacy policy explains how we handle contact information.'],
]

export default function FaqSection() {
  const { t } = useLanguage();
  return <section className="section-space bg-white"><Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]"><SectionHeading eyebrow={t("Before we get started")} title={t("A clear starting point.")} /><div>{questions.map(([question, answer]) => <details key={question} className="faq-item"><summary>{t(question)}<span aria-hidden="true">+</span></summary><p>{t(answer)}</p></details>)}</div></Container></section>
}
