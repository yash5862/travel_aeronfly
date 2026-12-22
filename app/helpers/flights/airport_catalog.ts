export type AirportRecord = {
  iata: string
  city: string
  name: string
  country: string
  popular?: boolean
}

/** Public IATA airports used for search suggestions. Flight search still submits the IATA code. */
export const AIRPORT_CATALOG: AirportRecord[] = [
  {
    iata: 'DEL',
    city: 'New Delhi',
    name: 'Indira Gandhi International',
    country: 'India',
    popular: true,
  },
  {
    iata: 'BOM',
    city: 'Mumbai',
    name: 'Chhatrapati Shivaji Maharaj International',
    country: 'India',
    popular: true,
  },
  {
    iata: 'BLR',
    city: 'Bengaluru',
    name: 'Kempegowda International',
    country: 'India',
    popular: true,
  },
  { iata: 'MAA', city: 'Chennai', name: 'Chennai International', country: 'India', popular: true },
  {
    iata: 'HYD',
    city: 'Hyderabad',
    name: 'Rajiv Gandhi International',
    country: 'India',
    popular: true,
  },
  {
    iata: 'CCU',
    city: 'Kolkata',
    name: 'Netaji Subhas Chandra Bose International',
    country: 'India',
    popular: true,
  },
  { iata: 'GOI', city: 'Goa', name: 'Goa International', country: 'India', popular: true },
  { iata: 'GOX', city: 'Goa', name: 'Manohar International', country: 'India', popular: true },
  { iata: 'PNQ', city: 'Pune', name: 'Pune Airport', country: 'India', popular: true },
  {
    iata: 'AMD',
    city: 'Ahmedabad',
    name: 'Sardar Vallabhbhai Patel International',
    country: 'India',
    popular: true,
  },
  { iata: 'COK', city: 'Kochi', name: 'Cochin International', country: 'India', popular: true },
  { iata: 'JAI', city: 'Jaipur', name: 'Jaipur International', country: 'India' },
  { iata: 'LKO', city: 'Lucknow', name: 'Chaudhary Charan Singh International', country: 'India' },
  { iata: 'IXC', city: 'Chandigarh', name: 'Chandigarh International', country: 'India' },
  {
    iata: 'GAU',
    city: 'Guwahati',
    name: 'Lokpriya Gopinath Bordoloi International',
    country: 'India',
  },
  { iata: 'TRV', city: 'Thiruvananthapuram', name: 'Trivandrum International', country: 'India' },
  { iata: 'CCJ', city: 'Kozhikode', name: 'Calicut International', country: 'India' },
  { iata: 'IXE', city: 'Mangaluru', name: 'Mangaluru International', country: 'India' },
  { iata: 'VTZ', city: 'Visakhapatnam', name: 'Visakhapatnam Airport', country: 'India' },
  { iata: 'PAT', city: 'Patna', name: 'Jay Prakash Narayan Airport', country: 'India' },
  { iata: 'BBI', city: 'Bhubaneswar', name: 'Biju Patnaik International', country: 'India' },
  { iata: 'IDR', city: 'Indore', name: 'Devi Ahilya Bai Holkar Airport', country: 'India' },
  { iata: 'NAG', city: 'Nagpur', name: 'Dr. Babasaheb Ambedkar International', country: 'India' },
  { iata: 'SXR', city: 'Srinagar', name: 'Sheikh ul-Alam International', country: 'India' },
  { iata: 'IXB', city: 'Bagdogra', name: 'Bagdogra Airport', country: 'India' },
  { iata: 'IXR', city: 'Ranchi', name: 'Birsa Munda Airport', country: 'India' },
  { iata: 'RPR', city: 'Raipur', name: 'Swami Vivekananda Airport', country: 'India' },
  { iata: 'VNS', city: 'Varanasi', name: 'Lal Bahadur Shastri International', country: 'India' },
  { iata: 'ATQ', city: 'Amritsar', name: 'Sri Guru Ram Dass Jee International', country: 'India' },
  { iata: 'IXJ', city: 'Jammu', name: 'Jammu Airport', country: 'India' },
  { iata: 'DED', city: 'Dehradun', name: 'Jolly Grant Airport', country: 'India' },
  { iata: 'UDR', city: 'Udaipur', name: 'Maharana Pratap Airport', country: 'India' },
  { iata: 'JDH', city: 'Jodhpur', name: 'Jodhpur Airport', country: 'India' },
  { iata: 'BDQ', city: 'Vadodara', name: 'Vadodara Airport', country: 'India' },
  { iata: 'STV', city: 'Surat', name: 'Surat Airport', country: 'India' },
  { iata: 'RAJ', city: 'Rajkot', name: 'Rajkot International', country: 'India' },
  { iata: 'IXA', city: 'Agartala', name: 'Maharaja Bir Bikram Airport', country: 'India' },
  { iata: 'IMF', city: 'Imphal', name: 'Imphal International', country: 'India' },
  { iata: 'DIB', city: 'Dibrugarh', name: 'Dibrugarh Airport', country: 'India' },
  { iata: 'IXZ', city: 'Port Blair', name: 'Veer Savarkar International', country: 'India' },
  { iata: 'TRZ', city: 'Tiruchirappalli', name: 'Tiruchirappalli International', country: 'India' },
  { iata: 'CJB', city: 'Coimbatore', name: 'Coimbatore International', country: 'India' },
  { iata: 'IXM', city: 'Madurai', name: 'Madurai Airport', country: 'India' },
  { iata: 'VGA', city: 'Vijayawada', name: 'Vijayawada Airport', country: 'India' },
  { iata: 'TIR', city: 'Tirupati', name: 'Tirupati Airport', country: 'India' },
  { iata: 'HBX', city: 'Hubballi', name: 'Hubballi Airport', country: 'India' },
  { iata: 'IXU', city: 'Aurangabad', name: 'Aurangabad Airport', country: 'India' },
  { iata: 'KLH', city: 'Kolhapur', name: 'Kolhapur Airport', country: 'India' },
  {
    iata: 'DXB',
    city: 'Dubai',
    name: 'Dubai International',
    country: 'United Arab Emirates',
    popular: true,
  },
  { iata: 'AUH', city: 'Abu Dhabi', name: 'Zayed International', country: 'United Arab Emirates' },
  { iata: 'DOH', city: 'Doha', name: 'Hamad International', country: 'Qatar' },
  { iata: 'SIN', city: 'Singapore', name: 'Changi', country: 'Singapore', popular: true },
  { iata: 'BKK', city: 'Bangkok', name: 'Suvarnabhumi', country: 'Thailand' },
  { iata: 'KUL', city: 'Kuala Lumpur', name: 'Kuala Lumpur International', country: 'Malaysia' },
  { iata: 'HKG', city: 'Hong Kong', name: 'Hong Kong International', country: 'Hong Kong' },
  { iata: 'LHR', city: 'London', name: 'Heathrow', country: 'United Kingdom' },
  { iata: 'LGW', city: 'London', name: 'Gatwick', country: 'United Kingdom' },
  { iata: 'CDG', city: 'Paris', name: 'Charles de Gaulle', country: 'France' },
  { iata: 'FRA', city: 'Frankfurt', name: 'Frankfurt Airport', country: 'Germany' },
  { iata: 'AMS', city: 'Amsterdam', name: 'Schiphol', country: 'Netherlands' },
  {
    iata: 'JFK',
    city: 'New York',
    name: 'John F. Kennedy International',
    country: 'United States',
  },
  { iata: 'EWR', city: 'Newark', name: 'Newark Liberty International', country: 'United States' },
  {
    iata: 'SFO',
    city: 'San Francisco',
    name: 'San Francisco International',
    country: 'United States',
  },
  { iata: 'ORD', city: 'Chicago', name: "O'Hare International", country: 'United States' },
  { iata: 'YYZ', city: 'Toronto', name: 'Pearson International', country: 'Canada' },
  { iata: 'SYD', city: 'Sydney', name: 'Kingsford Smith', country: 'Australia' },
  { iata: 'MEL', city: 'Melbourne', name: 'Melbourne Airport', country: 'Australia' },
  { iata: 'NRT', city: 'Tokyo', name: 'Narita International', country: 'Japan' },
  { iata: 'HND', city: 'Tokyo', name: 'Haneda', country: 'Japan' },
  { iata: 'ICN', city: 'Seoul', name: 'Incheon International', country: 'South Korea' },
  { iata: 'KTM', city: 'Kathmandu', name: 'Tribhuvan International', country: 'Nepal' },
  { iata: 'CMB', city: 'Colombo', name: 'Bandaranaike International', country: 'Sri Lanka' },
  { iata: 'DAC', city: 'Dhaka', name: 'Hazrat Shahjalal International', country: 'Bangladesh' },
  { iata: 'MLE', city: 'Male', name: 'Velana International', country: 'Maldives' },
]

function normalize(value: string) {
  return value.trim().toLowerCase()
}

export function searchAirports(query: string, limit = 8): AirportRecord[] {
  const needle = normalize(query)
  if (!needle) {
    return AIRPORT_CATALOG.filter((airport) => airport.popular).slice(0, limit)
  }

  const scored = AIRPORT_CATALOG.map((airport) => {
    const iata = airport.iata.toLowerCase()
    const city = normalize(airport.city)
    const name = normalize(airport.name)
    const country = normalize(airport.country)
    let score = 0
    if (iata === needle) score = 100
    else if (iata.startsWith(needle)) score = 90
    else if (city.startsWith(needle)) score = 80
    else if (city.includes(needle)) score = 70
    else if (name.includes(needle)) score = 60
    else if (country.startsWith(needle)) score = 40
    return { airport, score }
  })
    .filter((row) => row.score > 0)
    .sort(
      (left, right) =>
        right.score - left.score || left.airport.city.localeCompare(right.airport.city)
    )

  return scored.slice(0, limit).map((row) => row.airport)
}

export function airportByIata(iata: string): AirportRecord | null {
  const code = iata.trim().toUpperCase()
  return AIRPORT_CATALOG.find((airport) => airport.iata === code) ?? null
}
