import { useSearchParams } from 'react-router'
import { useEffect } from 'react'
import BusinessEnquiryPage from './BusinessEnquiryPage'
import WebsiteEnquiryPage from './WebsiteEnquiryPage'

const websiteDesigns = ['general', 'painting', 'coffee', 'salon', 'garage', 'construction', 'restaurant', 'barber']

export default function EnquiryPage() {
  const [params] = useSearchParams()
  const painting = ['painting', 'painting-v1'].includes(params.get('design') ?? '')
  useEffect(() => { if (painting) window.location.replace('/painting/quote') }, [painting])
  if (painting) return <div className="p-8"><p>Opening MT decoration’s quote form… <a href="/painting/quote">Continue to your painting quote</a></p></div>
  const website = params.get('type') === 'website' || websiteDesigns.includes(params.get('design') ?? '')
  return website ? <WebsiteEnquiryPage /> : <BusinessEnquiryPage key={params.get('type') ?? 'business'} />
}
