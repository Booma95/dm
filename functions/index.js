const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");
const https = require("https");

admin.initializeApp();
const db = admin.firestore();

function sendSMS(numbers, message) {
  return new Promise((resolve, reject) => {
    const apiKey = process.env.FAST2SMS_KEY;
    if (!apiKey) return reject(new Error("FAST2SMS_KEY not set"));

    const body = JSON.stringify({
      route: "q",
      message,
      language: "english",
      flash: 0,
      numbers: numbers.join(","),
    });

    const options = {
      hostname: "www.fast2sms.com",
      path: "/dev/bulkV2",
      method: "POST",
      headers: {
        authorization: apiKey,
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try { resolve(JSON.parse(data)) } catch { resolve(data) }
      });
    });
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

// Trigger: new SOS created
exports.onSOSCreated = onDocumentCreated("sos/{sosId}", async (event) => {
  const sos = event.data.data();

  // 1. SMS the user's emergency contact
  try {
    const userDoc = await db.collection("users").doc(sos.userId).get();
    if (userDoc.exists) {
      const userData = userDoc.data();
      const emergencyPhone = userData.emergencyContact;
      if (emergencyPhone) {
        const cleaned = emergencyPhone.replace(/\D/g, "").slice(-10);
        if (cleaned.length === 10) {
          await sendSMS(
            [cleaned],
            `ALERT: ${userData.name || "Someone"} has sent an SOS (${sos.type}) from ${sos.location}. Automated message from RescueNet.`
          );
          console.log(`Emergency contact SMS sent to ${cleaned}`);
        }
      }
    }
  } catch (err) {
    console.error("Failed to SMS emergency contact:", err);
  }

  // 2. SMS all rescuers and admins
  try {
    const rescuers = await db
      .collection("users")
      .where("role", "in", ["rescuer", "admin"])
      .get();

    const phones = [];
    rescuers.forEach((doc) => {
      const data = doc.data();
      if (data.phone) {
        const cleaned = data.phone.replace(/\D/g, "").slice(-10);
        if (cleaned.length === 10) phones.push(cleaned);
      }
    });

    if (phones.length > 0) {
      await sendSMS(
        phones,
        `NEW SOS: ${sos.type} by ${sos.userName} at ${sos.location}. GPS: ${sos.gps || "unavailable"}. Open RescueNet to respond.`
      );
      console.log(`SOS SMS sent to ${phones.length} rescuers`);
    }
  } catch (err) {
    console.error("Failed to SMS rescuers:", err);
  }
});

// Trigger: admin broadcasts a new alert
exports.onAlertBroadcast = onDocumentCreated("alerts/{alertId}", async (event) => {
  const alert = event.data.data();

  try {
    const usersSnap = await db.collection("users").get();
    const phones = [];
    usersSnap.forEach((doc) => {
      const data = doc.data();
      if (data.phone) {
        const cleaned = data.phone.replace(/\D/g, "").slice(-10);
        if (cleaned.length === 10) phones.push(cleaned);
      }
    });

    if (phones.length === 0) {
      console.log("No phone numbers found");
      return;
    }

    const chunkSize = 1000;
    for (let i = 0; i < phones.length; i += chunkSize) {
      await sendSMS(
        phones.slice(i, i + chunkSize),
        `RescueNet ${alert.level}: ${alert.message} - Stay safe and follow official instructions.`
      );
    }

    console.log(`Alert SMS sent to ${phones.length} users`);
  } catch (err) {
    console.error("Failed to broadcast alert SMS:", err);
  }
});
