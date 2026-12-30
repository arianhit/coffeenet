export const businessHelpOptions = [
  { value: 'visit', label: 'A free business visit', hint: 'An initial conversation at your workplace to find what wastes time or money.' },
  { value: 'assessment', label: 'A practical improvement plan', hint: 'A fixed assessment from £99, with the scope and total price agreed first.' },
  { value: 'project', label: 'Putting an improvement into practice', hint: 'A tailored project from £199 to make an agreed change happen.' },
  { value: 'process', label: 'Simpler processes and less admin', hint: 'Improve bookings, enquiries, handovers or everyday workflows.' },
  { value: 'technology', label: 'Technology, automation or AI', hint: 'Find practical tools that solve an everyday problem.' },
  { value: 'website', label: 'A website project', hint: 'Tell us about a new website or improvements to your current one.' },
  { value: 'support', label: 'Continuing support', hint: 'Optional monthly support from £29 to help keep improvements working.' },
  { value: 'unsure', label: 'Help me find a starting point', hint: 'Talk through your challenges and work out the next step together.' },
] as const

export type BusinessHelp = typeof businessHelpOptions[number]['value'] | ''
export type BusinessEnquiryDetails = { name: string; industry: string; location: string; personName: string; email: string; phone: string }

export const businessEnquiryFields = [
  { key: 'name', title: 'What’s your business called?', label: 'Business name', hint: 'The name your customers know you by.', placeholder: 'e.g. The Corner Shop', type: 'text', autoComplete: 'organization', maxLength: 80, required: true },
  { key: 'industry', title: 'What does your business do?', label: 'Industry or type of business', hint: 'Any business, any industry. Describe yours in your own words.', placeholder: 'e.g. Accountancy, retail, construction or something else', type: 'text', autoComplete: 'off', maxLength: 60, required: true },
  { key: 'location', title: 'Where is your business based?', label: 'Town or postcode', hint: 'A town or postcode is enough. We start locally in South Yorkshire and will confirm whether a visit is practical.', placeholder: 'e.g. Rotherham or S61 2LJ', type: 'text', autoComplete: 'off', maxLength: 80, required: true },
  { key: 'personName', title: 'Who should we speak to?', label: 'Your name', hint: 'The person we should contact about this enquiry.', placeholder: 'e.g. Alex Taylor', type: 'text', autoComplete: 'name', maxLength: 80, required: true },
  { key: 'email', title: 'Where should we reply?', label: 'Email address', hint: 'We will use this to reply about your business.', placeholder: 'you@yourbusiness.co.uk', type: 'email', autoComplete: 'email', maxLength: 254, required: true },
  { key: 'phone', title: 'Would you like to share a phone number?', label: 'Telephone number', hint: 'Optional. Add a number if you would like us to discuss your enquiry by phone.', placeholder: 'e.g. 07700 900123', type: 'tel', autoComplete: 'tel', maxLength: 40, required: false },
] as const
