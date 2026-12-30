export const restaurantBase = '/preview/restaurant'
export const foodPhoto = (name: string) => `/demos/restaurant/${name}.jpg`
export type MenuItem = { id: string; name: string; category: 'Pizza' | 'Sides' | 'Drinks'; description: string; price: number; photo?: string; label?: string; allergens: string }
export const menu: MenuItem[] = [
  { id: 'margherita', name: 'The Margherita', category: 'Pizza', description: 'Tomato, creamy mozzarella, fresh basil. A classic for a reason.', price: 1095, photo: 'margherita', label: 'Vegetarian', allergens: 'Wheat, milk' },
  { id: 'pepperoni', name: 'Pepperoni Please', category: 'Pizza', description: 'Tomato, mozzarella and a generous helping of pepperoni.', price: 1395, photo: 'pepperoni', label: 'House favourite', allergens: 'Wheat, milk' },
  { id: 'garden', name: 'Garden Party', category: 'Pizza', description: 'Roasted peppers, mushrooms, red onion, mozzarella and basil.', price: 1295, photo: 'pizza', label: 'Vegetarian', allergens: 'Wheat, milk' },
  { id: 'hot', name: 'A Little Heat', category: 'Pizza', description: 'Pepperoni, chilli, mozzarella and a drizzle of hot honey.', price: 1495, photo: 'pepperoni', label: 'Spicy', allergens: 'Wheat, milk' },
  { id: 'fries', name: 'Golden Fries', category: 'Sides', description: 'Crisp, golden fries with a pinch of sea salt.', price: 395, photo: 'fries', allergens: 'Prepared in a shared kitchen' },
  { id: 'dip', name: 'Garlic & Herb Dip', category: 'Sides', description: 'For the crusts. For the fries. For absolutely everything.', price: 150, allergens: 'Milk, egg' },
  { id: 'lemonade', name: 'Cloudy Lemonade', category: 'Drinks', description: 'A bright, refreshing lemon fizz. 330ml can.', price: 250, allergens: 'See packaging in a real restaurant' },
  { id: 'cola', name: 'Classic Cola', category: 'Drinks', description: 'The familiar favourite, served chilled. 330ml can.', price: 250, allergens: 'See packaging in a real restaurant' },
]
export const money = (pence: number) => `£${(pence / 100).toFixed(2)}`
export type BasketLine = { key: string; itemId: string; large: boolean; dip: boolean; quantity: number }
export type Fulfilment = 'collection' | 'delivery'
export function linePrice(line: BasketLine) {
  const item = menu.find(item => item.id === line.itemId)!
  return item.price + (item.category === 'Pizza' && line.large ? 300 : 0) + (item.category === 'Pizza' && line.dip ? 150 : 0)
}
export function totals(lines: BasketLine[], method: Fulfilment, coupon: boolean) {
  const subtotal = lines.reduce((sum, line) => sum + linePrice(line) * line.quantity, 0)
  const pizzaCount = lines.reduce((sum, line) => sum + (menu.find(item => item.id === line.itemId)?.category === 'Pizza' ? line.quantity : 0), 0)
  const pairSaving = Math.floor(pizzaCount / 2) * 400
  const codeSaving = coupon ? Math.round(subtotal * .1) : 0
  const discount = Math.max(pairSaving, codeSaving)
  const delivery = method === 'delivery' && subtotal > 0 ? 299 : 0
  return { subtotal, discount, delivery, total: subtotal - discount + delivery, offer: discount === 0 ? '' : pairSaving >= codeSaving ? 'Pizza pairs offer' : 'HELLO10 offer' }
}
export function readBasket(): BasketLine[] {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem('ciao-demo-basket') || '[]')
    if (!Array.isArray(value)) return []
    const seen = new Set<string>()
    return value.filter((line): line is BasketLine => {
      if (!line || typeof line !== 'object') return false
      const item = menu.find(item => item.id === line.itemId)
      const valid = !!item && typeof line.large === 'boolean' && typeof line.dip === 'boolean' && Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= 20 && (item.category === 'Pizza' || (!line.large && !line.dip)) && line.key === `${line.itemId}-${line.large}-${line.dip}` && !seen.has(line.key)
      if (valid) seen.add(line.key)
      return valid
    }).slice(0, 40)
  } catch { return [] }
}
