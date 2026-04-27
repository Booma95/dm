const API_KEY = import.meta.env.VITE_FAST2SMS_KEY

export async function sendSMS(numbers, message) {
  if (!numbers || numbers.length === 0) return
  const cleaned = numbers
    .map(n => n.replace(/\D/g, '').slice(-10))
    .filter(n => n.length === 10)
  if (cleaned.length === 0) return

  try {
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'q',
        message,
        language: 'english',
        flash: 0,
        numbers: cleaned.join(','),
      }),
    })
    const data = await res.json()
    console.log('SMS response:', data)
    return data
  } catch (err) {
    console.error('SMS failed:', err)
  }
}
