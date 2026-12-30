import { jsPDF } from 'jspdf'
import { palettes, type Business } from './model'

// Loaded only when a visitor requests a Persian PDF. The font is self-hosted,
// and the brochure is assembled locally without transmitting business details.
export async function downloadPersianBrochure(business: Business) {
  const response = await fetch('/fonts/persian/Amiri-Regular.ttf')
  if (!response.ok) throw new Error('بارگیری قلم بروشور ممکن نشد. لطفاً دوباره تلاش کنید.')
  const bytes = new Uint8Array(await response.arrayBuffer())
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192))
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  pdf.addFileToVFS('Amiri-Regular.ttf', btoa(binary))
  pdf.addFont('Amiri-Regular.ttf', 'Amiri', 'normal')
  pdf.setFont('Amiri')
  pdf.setLanguage('fa-IR')
  pdf.setProperties({ title: `${business.name} — بروشور کسب‌وکار`, subject: 'پیش‌نویس بروشور برای بررسی', creator: 'Coffeenet' })
  const clean = (text: string) => text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim()
  let y = 25
  const palette = palettes[business.colour]
  function page() {
    pdf.setFillColor(palette.paper)
    pdf.rect(0, 0, 210, 297, 'F')
    pdf.setTextColor(palette.ink)
    pdf.setDrawColor(palette.ink)
    pdf.line(20, 15, 190, 15)
    y = 27
  }
  function write(text: string, size = 15, gap = 8) {
    pdf.setFontSize(size)
    for (const paragraph of clean(text).split('\n')) {
      const lines = pdf.splitTextToSize(paragraph, 165) as string[]
      for (const line of lines) {
        if (y > 265) { pdf.addPage(); page() }
        // jsPDF shapes Arabic-script text and applies its contextual bidi pass.
        // Forcing the input to RTL here would reverse the shaped glyphs twice.
        pdf.text(line, 190, y, { align: 'right' })
        y += gap
      }
    }
    y += 3
  }
  page()
  write(business.name, 27, 13)
  write([business.industry, business.location].filter(Boolean).join(' · '), 15)
  y += 3
  write('درباره کسب‌وکار ما', 20, 10)
  write(business.offer)
  if (business.services.trim()) {
    y += 3
    write('خدمات ما', 20, 10)
    for (const service of business.services.split('\n').filter(value => value.trim())) write(service)
  }
  y += 3
  write('با ما در تماس باشید', 20, 10)
  write(business.contact || 'اطلاعات تماس کسب‌وکار شما اینجا قرار می‌گیرد.')
  for (let number = 1; number <= pdf.getNumberOfPages(); number++) {
    pdf.setPage(number)
    pdf.setFontSize(10)
    pdf.setTextColor(90, 107, 110)
    pdf.text('طرح اولیه کافی‌نت — پیش از اشتراک‌گذاری، اطلاعات را بررسی کنید.', 190, 283, { align: 'right' })
    pdf.text(String(number), 20, 283)
  }
  pdf.save(`${clean(business.name).replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 70) || 'کسب‌وکار'}-بروشور.pdf`)
}
