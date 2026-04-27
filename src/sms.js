import { doc, getDoc, getDocs, collection, query, where } from 'firebase/firestore'
import { db } from './firebase'

const API_KEY = import.meta.env.VITE_FAST2SMS_KEY

async function callFast2SMS(numbers, message) {
  if (!numbers || numbers.length === 0) return
  const cleaned = numbers
    .map(n => String(n).replace(/\D/g, '').slice(-10))
    .filter(n => n.length === 10)
  if (cleaned.length === 0) {
    console.warn('SMS: no valid 10-digit numbers after cleaning', numbers)
    return
  }

  console.log('SMS: sending to', cleaned, '| message:', message)
  console.log('SMS: API key present?', !!API_KEY, '| key prefix:', API_KEY?.slice(0, 8))

  const url = `https://www.fast2sms.com/dev/bulkV2?authorization=${API_KEY}&route=q&message=${encodeURIComponent(message)}&language=english&flash=0&numbers=${cleaned.join(',')}`

  try {
    const res = await fetch(url, { method: 'GET' })
    const text = await res.text()
    console.log('SMS: raw response:', text)
    try {
      const data = JSON.parse(text)
      console.log('SMS: parsed response:', data)
      return data
    } catch {
      console.warn('SMS: could not parse response as JSON:', text)
    }
  } catch (err) {
    console.error('SMS: fetch error:', err.message)
    console.error('SMS: this is likely a CORS block — SMS may still have been sent, check Fast2SMS dashboard')
  }
}

export async function sendSOSSms(userId, sosType, gpsStatus) {
  // 1. SMS emergency contact
  try {
    const userSnap = await getDoc(doc(db, 'users', userId))
    if (userSnap.exists()) {
      const userData = userSnap.data()
      if (userData.emergencyContact) {
        await callFast2SMS(
          [userData.emergencyContact],
          `ALERT: ${userData.name || 'Someone'} sent an SOS (${sosType}) from ${gpsStatus}. Automated message from RescueNet.`
        )
        console.log('Emergency contact SMS sent to:', userData.emergencyContact)
      } else {
        console.warn('No emergency contact set for user')
      }
    }
  } catch (err) {
    console.error('Emergency contact SMS failed:', err)
  }

  // 2. SMS all rescuers and admins
  try {
    const rescuers = await getDocs(
      query(collection(db, 'users'), where('role', 'in', ['rescuer', 'admin']))
    )
    const phones = []
    rescuers.forEach(d => {
      if (d.data().phone) phones.push(d.data().phone)
    })
    if (phones.length > 0) {
      await callFast2SMS(
        phones,
        `NEW SOS: ${sosType} at ${gpsStatus}. Open RescueNet to respond immediately.`
      )
      console.log(`Rescuer SMS sent to ${phones.length} rescuers`)
    }
  } catch (err) {
    console.error('Rescuer SMS failed:', err)
  }
}

export async function sendAlertSms(alertLevel, alertMessage) {
  try {
    const usersSnap = await getDocs(collection(db, 'users'))
    const phones = []
    usersSnap.forEach(d => {
      if (d.data().phone) phones.push(d.data().phone)
    })
    if (phones.length === 0) {
      console.warn('No phone numbers found for alert SMS')
      return 0
    }
    // Chunk into 1000 per request
    for (let i = 0; i < phones.length; i += 1000) {
      await callFast2SMS(
        phones.slice(i, i + 1000),
        `RescueNet ${alertLevel}: ${alertMessage} - Stay safe and follow official instructions.`
      )
    }
    console.log(`Alert SMS sent to ${phones.length} users`)
    return phones.length
  } catch (err) {
    console.error('Alert SMS failed:', err)
    return 0
  }
}
