import { collection, addDoc, getDocs, deleteDoc, doc } from 'firebase/firestore'
import { db } from './firebase'

const safezones = [
  {
    name: 'Govt. Higher Secondary School — T. Nagar',
    type: 'School Shelter',
    capacity: 450,
    available: 380,
    lat: 13.0418,
    lng: 80.2341,
    status: 'Open',
    address: 'T. Nagar, Chennai',
    contact: '044-24343434'
  },
  {
    name: 'Corporation Community Hall — Adyar',
    type: 'Community Hall',
    capacity: 200,
    available: 145,
    lat: 13.0012,
    lng: 80.2565,
    status: 'Open',
    address: 'Adyar, Chennai',
    contact: '044-24435678'
  },
  {
    name: 'Medical Relief Camp — Anna Nagar',
    type: 'Medical Camp',
    capacity: 150,
    available: 90,
    lat: 13.0850,
    lng: 80.2101,
    status: 'Open',
    address: 'Anna Nagar, Chennai',
    contact: '044-26161234'
  },
  {
    name: 'Govt. School Shelter — Velachery',
    type: 'School Shelter',
    capacity: 300,
    available: 50,
    lat: 12.9815,
    lng: 80.2180,
    status: 'Full',
    address: 'Velachery, Chennai',
    contact: '044-22435555'
  },
  {
    name: 'Emergency Shelter — Tambaram',
    type: 'Relief Camp',
    capacity: 500,
    available: 420,
    lat: 12.9249,
    lng: 80.1000,
    status: 'Open',
    address: 'Tambaram, Chennai',
    contact: '044-22238888'
  },
  {
    name: 'Red Cross Relief Center — Egmore',
    type: 'Relief Camp',
    capacity: 250,
    available: 200,
    lat: 13.0732,
    lng: 80.2609,
    status: 'Open',
    address: 'Egmore, Chennai',
    contact: '044-28194000'
  },
  {
    name: 'Govt. School — Porur',
    type: 'School Shelter',
    capacity: 350,
    available: 280,
    lat: 13.0358,
    lng: 80.1567,
    status: 'Open',
    address: 'Porur, Chennai',
    contact: '044-24784444'
  }
]

export async function seedSafezones() {
  try {
    const existing = await getDocs(collection(db, 'safezones'))
    if (!existing.empty) {
      console.log('Safezones already exist, skipping seed')
      return false
    }
    for (const zone of safezones) {
      await addDoc(collection(db, 'safezones'), zone)
      console.log('Added:', zone.name)
    }
    console.log('All safezones added successfully!')
    return true
  } catch (err) {
    console.error('Error seeding safezones:', err)
    return false
  }
}