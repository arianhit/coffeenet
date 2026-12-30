export const base = '/preview/construction'
export const photos = {
  exterior: '/demos/construction/exterior.jpg',
  interior: '/demos/construction/interior.jpg',
  kitchen: '/demos/construction/kitchen.jpg',
  planning: '/demos/construction/planning.jpg',
}
export const projects = [
  { slug: 'woodland-house', name: 'The Woodland House', category: 'New builds', image: photos.exterior, alt: 'Timber-clad contemporary home among mature trees at dusk', subtitle: 'A home that opens up to the outdoors.', brief: 'A place to slow down, gather together, and feel connected to the garden. This example explores a contemporary family home with generous glazing and a restrained palette of timber, stone and steel.', detail: 'The design direction puts shared living spaces at the heart of the home. A sheltered terrace extends the living area outside, while the upper floor creates a quieter retreat.', features: ['Indoor–outdoor living', 'Natural timber finishes', 'Sheltered outdoor space'] },
  { slug: 'a-room-to-gather', name: 'A Room to Gather', category: 'Renovations', image: photos.interior, alt: 'Light-filled living room with neutral furnishings and carefully detailed finishes', subtitle: 'More room for everyday life.', brief: 'A considered interior renovation, designed around the moments that make a house a home. Warm textures and a quieter colour palette bring a sense of ease to this example living space.', detail: 'This portfolio example shows how a builder can present the thinking behind a renovation, from the initial brief to the finishes that tie the space together.', features: ['Open living space', 'A warm material palette', 'Carefully finished interiors'] },
  { slug: 'inside-out', name: 'Inside / Outside', category: 'Extensions', image: photos.kitchen, alt: 'Open dining space connected to a timber terrace by large sliding glass doors', subtitle: 'A new connection to the garden.', brief: 'Space for long lunches, busy mornings, and doors thrown open on warm days. This example brings together dining, living and outdoor space with a simple, generous layout.', detail: 'Large glazed openings and continuous timber tones draw the eye through the room. The result is a useful example of how to photograph and explain an extension on a contractor’s website.', features: ['Garden connection', 'Generous natural light', 'Open-plan dining'] },
]
export const services = [
  { title: 'Extensions', text: 'Keep the place you love. Make the room you need.', detail: 'From a brighter kitchen to a new family living space, an extension should feel like a natural part of your home.', image: photos.kitchen, items: ['Rear & side extensions', 'Open-plan living', 'Structural alterations'] },
  { title: 'Renovations', text: 'A fresh chapter for a familiar place.', detail: 'Rework the layout, restore the details, and make every room work harder for the way you live.', image: photos.interior, items: ['Whole-home renovations', 'Kitchen & living spaces', 'Interior finishing'] },
  { title: 'New builds', text: 'From the first line on paper to the last detail.', detail: 'A new home is a chance to get the fundamentals right: the spaces, the materials, and the way everything comes together.', image: photos.exterior, items: ['Bespoke family homes', 'Architect-led projects', 'Build coordination'] },
]
