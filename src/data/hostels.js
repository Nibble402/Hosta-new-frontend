// Clearly labelled sample listings. Replace these with API data when the backend is ready.
export const hostels = [
  {
    id: 'green-courts', name: 'Green Courts Residence', area: 'Ojo, Lagos', campus: 'Lagos State University', distance: '8 min walk',
    price: 180000, period: 'per session', rating: 4.8, reviews: 32, rooms: 3, available: 4, verified: true,
    type: 'Shared room', amenities: ['24/7 power', 'Wi-Fi', 'Water'],
    image: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=85',
    imageAlt: 'Bright, tidy student bedroom with two beds', tint: 'sage',
  },
  {
    id: 'campus-nook', name: 'Campus Nook', area: 'Akoka, Lagos', campus: 'University of Lagos', distance: '5 min walk',
    price: 240000, period: 'per session', rating: 4.9, reviews: 48, rooms: 2, available: 2, verified: true,
    type: 'Shared room', amenities: ['Water', 'Security', 'Study area'],
    image: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=85',
    imageAlt: 'Warm, modern student room with natural light', tint: 'peach',
  },
  {
    id: 'the-palm-house', name: 'The Palm House', area: 'Ilishan-Remo, Ogun', campus: 'Babcock University', distance: '10 min walk',
    price: 320000, period: 'per session', rating: 4.7, reviews: 26, rooms: 1, available: 3, verified: true,
    type: 'Private room', amenities: ['Wi-Fi', 'Kitchen', 'Laundry'],
    image: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1000&q=85',
    imageAlt: 'Comfortable private room with a neatly made bed', tint: 'lilac',
  },
  {
    id: 'north-gate-lodge', name: 'North Gate Lodge', area: 'Zaria, Kaduna', campus: 'Ahmadu Bello University', distance: '12 min walk',
    price: 150000, period: 'per session', rating: 4.6, reviews: 19, rooms: 4, available: 6, verified: false,
    type: 'Shared room', amenities: ['Water', 'Security', 'Kitchen'],
    image: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1000&q=85',
    imageAlt: 'Simple, clean bedroom with a window', tint: 'blue',
  },
  {
    id: 'citrus-court', name: 'Citrus Court', area: 'Ile-Ife, Osun', campus: 'Obafemi Awolowo University', distance: '7 min walk',
    price: 210000, period: 'per session', rating: 4.8, reviews: 37, rooms: 2, available: 1, verified: true,
    type: 'Shared room', amenities: ['24/7 power', 'Water', 'Laundry'],
    image: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1000&q=85',
    imageAlt: 'Minimal bedroom in a student residence', tint: 'yellow',
  },
  {
    id: 'blue-door-studios', name: 'Blue Door Studios', area: 'Nsukka, Enugu', campus: 'University of Nigeria, Nsukka', distance: '9 min walk',
    price: 420000, period: 'per session', rating: 4.9, reviews: 21, rooms: 1, available: 2, verified: true,
    type: 'Self-contained', amenities: ['Wi-Fi', 'Private kitchen', 'Water'],
    image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=85',
    imageAlt: 'Private studio room with a desk and soft daylight', tint: 'rose',
  },
  {
    id: 'atlanta-hostel', name: 'Atlanta Hostel', area: 'Schoolgate, Oye Ekiti', campus: 'Federal University Oye Ekiti', distance: '9 min walk',
    price: 320000, period: 'per session', rating: 4.9, reviews: 21, rooms: 1, available: 2, verified: true,
    type: 'Self-contained', amenities: ['Wi-Fi', 'Private kitchen', 'Water'],
    image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=85',
    imageAlt: 'Private studio room with a desk and soft daylight', tint: 'rose', 
  },
];

export const campuses = [...new Set(hostels.map((hostel) => hostel.campus))];
