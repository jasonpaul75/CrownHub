if (process.env.FUNCTIONS_EMULATOR === 'true') {
  try {
    require('dotenv').config({ path: require('path').join(__dirname, '.env') })
  } catch (_) { /* optional local file */ }
}

const functions = require('firebase-functions')
const admin = require('firebase-admin')
const { FieldValue } = require('firebase-admin/firestore')
const Stripe = require('stripe')
const { Resend } = require('resend')
const QRCode = require('qrcode')
const {
  stripeSecret,
  webhookSecret,
  priceId,
  oneTimePriceId,
  resendApiKey,
  resendFrom,
  resendSupportTo,
  appUrl,
  twilioAccountSid,
  twilioAuthToken,
  twilioFromNumber,
} = require('./runtimeConfig')

admin.initializeApp()

const resend = resendApiKey && resendFrom ? new Resend(resendApiKey) : null
const twilio = (twilioAccountSid && twilioAuthToken && twilioFromNumber)
  ? require('twilio')(twilioAccountSid, twilioAuthToken)
  : null

async function sendContestantConfirmation(eventName, contestantEmail, contestantName, isPaid) {
  if (!resend || !contestantEmail || !contestantEmail.includes('@')) return
  try {
    await resend.emails.send({
      from: resendFrom,
      to: [contestantEmail.trim()],
      subject: `You're registered for ${eventName || 'the competition'}!`,
      html: `
        <p>Hi ${(contestantName || 'there').split(' ')[0]},</p>
        <p>You're all set! You've successfully ${isPaid ? 'registered and paid for' : 'registered for'} <strong>${eventName || 'the competition'}</strong>.</p>
        ${isPaid ? '<p>Check your email for your payment receipt from Stripe.</p>' : ''}
        <p>The event director will be in touch with more details. Good luck!</p>
        <p>— Crown Hub</p>
      `,
    })
    console.log('Sent contestant confirmation to', contestantEmail)
  } catch (err) {
    console.error('Failed to send contestant confirmation:', err.message)
  }
}

async function sendTicketEmail(eventName, customerEmail, tickets, _eventId) {
  if (!resend || !customerEmail || !customerEmail.includes('@') || !tickets?.length) {
    if (tickets?.length > 0 && !resend) {
      console.warn('Ticket email skipped: Resend not configured. Set resend.api_key and resend.from. See EMAIL_SETUP.md.')
    }
    return
  }
  try {
    const qrRows = []
    for (const t of tickets) {
      const dataUrl = await QRCode.toDataURL(t.ticketId, { width: 200, margin: 2 })
      qrRows.push(`
        <tr>
          <td style="padding:16px;border:1px solid #ddd;text-align:center;">
            <p style="margin:0 0 8px 0;font-weight:600;">${escapeHtml(t.portionName || 'Event ticket')}</p>
            <img src="${dataUrl}" alt="QR code" style="width:200px;height:200px;" />
            <p style="margin:8px 0 0 0;font-size:12px;color:#666;">Show this at entry</p>
          </td>
        </tr>
      `)
    }
    const html = `
      <p>Hi,</p>
      <p>Your ticket(s) for <strong>${escapeHtml(eventName || 'the event')}</strong> are attached. Present the QR code(s) at the door.</p>
      <table style="border-collapse:collapse;margin:24px 0;">
        ${qrRows.join('')}
      </table>
      <p>— Crown Hub</p>
    `
    console.log('Sending ticket email to', customerEmail, 'tickets=', tickets.length)
    await resend.emails.send({
      from: resendFrom,
      to: [customerEmail.trim()],
      subject: `Your tickets for ${eventName || 'the event'}`,
      html,
    })
    console.log('Sent ticket email to', customerEmail)
  } catch (err) {
    console.error('Failed to send ticket email:', err.message, err)
  }
}

function escapeHtml(s) {
  if (!s) return ''
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

async function sendRegistrationEmail(recipientEmail, eventName, contestantName, registrationId, lineItems, invoiceCents, opts = {}) {
  if (!resend || !recipientEmail || !recipientEmail.includes('@')) {
    if (registrationId && !resend) {
      console.warn('Registration email skipped: Resend not configured.')
    }
    return
  }
  try {
    const dataUrl = await QRCode.toDataURL(registrationId, { width: 200, margin: 2 })
    const itemRows = (lineItems || []).map((li) =>
      `<tr><td style="padding:8px 12px;border-bottom:1px solid #eee;">${escapeHtml(li.name || 'Item')}</td><td style="padding:8px 12px;text-align:right;border-bottom:1px solid #eee;">$${((li.priceCents || 0) / 100).toFixed(2)}</td></tr>`
    ).join('')
    const portalPara = (appUrl && opts.eventId)
      ? `<p style="margin-top:20px;">View your contestant profile, update your photo, and pay fees: <a href="${escapeHtml(appUrl.replace(/\/$/, '') + '/contestant/event/' + opts.eventId)}">Contestant Portal</a></p>`
      : ''
    const html = `
      <p>Hi ${(contestantName || 'there').split(' ')[0]},</p>
      <p>You're registered for <strong>${escapeHtml(eventName || 'the event')}</strong>. Your invoice and QR code are below.</p>
      <table style="border-collapse:collapse;margin:16px 0;border:1px solid #ddd;">
        <thead><tr style="background:#f5f5f5;"><th style="padding:8px 12px;text-align:left;">Item</th><th style="padding:8px 12px;text-align:right;">Price</th></tr></thead>
        <tbody>${itemRows}</tbody>
        <tfoot><tr><td style="padding:8px 12px;font-weight:bold;">Total</td><td style="padding:8px 12px;text-align:right;font-weight:bold;">$${((invoiceCents || 0) / 100).toFixed(2)}</td></tr></tfoot>
      </table>
      <p style="margin:24px 0 8px 0;font-weight:600;">Your check-in QR code (show at event):</p>
      <p><img src="${dataUrl}" alt="QR code" style="width:200px;height:200px;" /></p>
      <p style="font-size:12px;color:#666;">Present this QR at check-in. Same QR works for schedule tracking if enabled.</p>
      ${portalPara}
      <p>— Crown Hub</p>
    `
    await resend.emails.send({
      from: resendFrom,
      to: [recipientEmail.trim()],
      subject: `Registration & invoice – ${escapeHtml(eventName || 'the event')}`,
      html,
    })
    console.log('Sent registration email to', recipientEmail)
  } catch (err) {
    console.error('Failed to send registration email:', err.message)
    throw err
  }
}

async function sendMarketplaceOrderConfirmation(buyerEmail, orderId, itemsSummary, totalCents) {
  if (!resend || !buyerEmail || !buyerEmail.includes('@')) return
  try {
    const itemList = itemsSummary.map((it) => `• ${escapeHtml(it.name || 'Item')} × ${it.quantity || 1}`).join('<br>')
    await resend.emails.send({
      from: resendFrom,
      to: [buyerEmail.trim()],
      subject: 'Order confirmed – Crown Hub Marketplace',
      html: `
        <p>Thanks for your purchase!</p>
        <p>Order #${escapeHtml(String(orderId).slice(-8))}</p>
        <p><strong>Items:</strong><br>${itemList}</p>
        <p><strong>Total:</strong> $${(totalCents / 100).toFixed(2)}</p>
        <p>You can view your order history in the Crown Hub app under Orders.</p>
        <p>— Crown Hub</p>
      `,
    })
    console.log('Sent marketplace order confirmation to', buyerEmail)
  } catch (err) {
    console.error('Failed to send marketplace order confirmation:', err.message)
  }
}

async function sendStoreOrderConfirmation(customerEmail, orderId, items, eventName, totalCents) {
  if (!resend || !customerEmail || !customerEmail.includes('@')) return
  try {
    const itemList = (items || []).map((it) => `• ${escapeHtml(it.name || 'Item')} × ${it.quantity || 1}`).join('<br>')
    await resend.emails.send({
      from: resendFrom,
      to: [customerEmail.trim()],
      subject: `Order confirmed – ${escapeHtml(eventName || 'Crown Hub Event')}`,
      html: `
        <p>Thanks for your purchase!</p>
        <p>Order #${escapeHtml(String(orderId).slice(-8))}</p>
        <p><strong>Items:</strong><br>${itemList || '—'}</p>
        <p><strong>Total:</strong> $${((totalCents || 0) / 100).toFixed(2)}</p>
        <p>You can view your order in the Crown Hub app under the event store.</p>
        <p>— Crown Hub</p>
      `,
    })
    console.log('Sent store order confirmation to', customerEmail)
  } catch (err) {
    console.error('Failed to send store order confirmation:', err.message)
  }
}

async function sendBookingStatusEmail(buyerEmail, status, vendorUsername, itemName, slotDate, slotTime) {
  if (!resend || !buyerEmail || !buyerEmail.includes('@')) return
  try {
    const action = status === 'accepted' ? 'accepted' : 'declined'
    const subject = status === 'accepted'
      ? `Booking ${action}: ${itemName || 'Service'} with @${vendorUsername || 'Vendor'}`
      : `Booking ${action}: ${itemName || 'Service'}`
    await resend.emails.send({
      from: resendFrom,
      to: [buyerEmail.trim()],
      subject,
      html: `
        <p>Your booking request has been ${action}.</p>
        <p><strong>${escapeHtml(itemName || 'Service')}</strong> with @${escapeHtml(vendorUsername || 'Vendor')}</p>
        ${slotDate ? `<p>Time: ${escapeHtml(slotDate)} ${slotTime || ''}</p>` : ''}
        <p>Log in to Crown Hub to view details and manage your bookings.</p>
        <p>— Crown Hub</p>
      `,
    })
    console.log('Sent booking status email to', buyerEmail, status)
  } catch (err) {
    console.error('Failed to send booking status email:', err.message)
  }
}

const stripe = stripeSecret ? new Stripe(stripeSecret, { apiVersion: '2023-10-16' }) : null

/**
 * Creates a Stripe Checkout session for director access.
 * data.mode: 'subscription' (monthly) or 'one_time' (pay per event)
 */
exports.createCheckoutSession = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const mode = data.mode === 'one_time' ? 'one_time' : 'subscription'
  const price = mode === 'one_time' ? oneTimePriceId : priceId
  if (!stripe || !price) {
    throw new functions.https.HttpsError('failed-precondition', mode === 'one_time' ? 'Pay-per-event is not configured. Contact support.' : 'Billing is not configured. Contact support.')
  }

  const userId = context.auth.uid
  const userEmail = context.auth.token?.email || data.email

  try {
    const doc = await admin.firestore().collection('users').doc(userId).get()
    const userData = doc.exists ? doc.data() : {}
    if (userData.role !== 'director') {
      throw new functions.https.HttpsError('permission-denied', 'Only directors can subscribe.')
    }

    const origin = data.origin || (data.successUrl ? new URL(data.successUrl).origin : '')
    const base = origin || 'https://crown-hub-586a9.web.app'

    // Create customer first (required for Accounts V2 test mode)
    const customer = await stripe.customers.create({
      email: userEmail || undefined,
      metadata: { userId },
    })

    const session = await stripe.checkout.sessions.create({
      mode: mode === 'one_time' ? 'payment' : 'subscription',
      payment_method_types: ['card'],
      payment_method_options: { card: { request_three_d_secure: 'any' } },
      line_items: [{ price, quantity: 1 }],
      success_url: `${base}/director?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/director`,
      client_reference_id: userId,
      customer: customer.id,
      metadata: { userId, paymentMode: mode },
      ...(mode === 'one_time' && userEmail && {
        payment_intent_data: {
          statement_descriptor: 'CROWN HUB',
          receipt_email: userEmail,
        },
      }),
    })

    return { url: session.url }
  } catch (err) {
    if (err instanceof functions.https.HttpsError) throw err
    console.error('createCheckoutSession error:', err)
    const msg = err.message || err.type || 'Could not start checkout. Please try again.'
    throw new functions.https.HttpsError('internal', msg)
  }
})

// Webhook: use raw request (no Express) so we get rawBody for Stripe signature verification
// IMPORTANT: Stripe requires HTTP 200-299 to consider the webhook delivered. Every code path must send a response.
async function handleStripeWebhook(req, res) {
  const sendOk = () => { if (!res.headersSent) res.json({ received: true }) }

  if (req.method !== 'POST') {
    res.status(405).end()
    return
  }
  const sig = req.headers['stripe-signature']
  const rawBody = req.rawBody || req.body
  if (!rawBody || (typeof rawBody !== 'string' && !Buffer.isBuffer(rawBody))) {
    console.error('No raw body - payload type:', typeof rawBody)
    res.status(400).send('Webhook Error: Raw body required')
    return
  }
  const payload = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody

  let event
  try {
    if (!webhookSecret || !stripe) {
      console.error('Stripe webhook secret not configured')
      res.status(500).end()
      return
    }
    event = stripe.webhooks.constructEvent(payload, sig, webhookSecret)
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message)
    res.status(400).send(`Webhook Error: ${err.message}`)
    return
  }

  try {
    console.log('Stripe webhook received:', event.type, event.id)
    const db = admin.firestore()

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object
      const meta = session.metadata || {}
      const userId = session.client_reference_id || meta.userId

      if (userId) {
        const isOneTime = session.mode === 'payment'
        const access = isOneTime ? 'paid_one_time' : 'paid'
        console.log('checkout.session.completed userId=', userId, 'mode=', session.mode, 'access=', access)
        const updates = {
          directorAccess: access,
          stripeCustomerId: session.customer,
        }
        if (!isOneTime) updates.stripeSubscriptionId = session.subscription
        await db.collection('users').doc(userId).update(updates)
        console.log('Updated user', userId, 'directorAccess=' + access)
      } else if (meta.type === 'store_checkout' && meta.eventId && stripe) {
        const eventId = meta.eventId
        const sessionWithItems = await stripe.checkout.sessions.retrieve(session.id, { expand: ['line_items.data.price.product'] })
        const lineItems = sessionWithItems.line_items?.data || []
        const items = lineItems.map((li) => ({
          name: li?.description || li?.price?.product?.name || 'Item',
          quantity: li?.quantity || 1,
          unit_amount: li?.price?.unit_amount || li?.amount_total || 0,
        }))
        const orderData = {
          type: 'store',
          stripeSessionId: session.id,
          customerEmail: session.customer_email || session.customer_details?.email || '',
          amountTotal: session.amount_total || 0,
          items,
          createdAt: FieldValue.serverTimestamp(),
        }
        if (meta.userId) orderData.userId = meta.userId
        const orderRef = await db.collection('events').doc(eventId).collection('orders').add(orderData)
        console.log('Saved store order for event', eventId, 'meta.tickets=', !!meta.tickets)
        const customerEmail = session.customer_email || session.customer_details?.email || ''
        if (!meta.tickets) {
          console.log('No ticket metadata - purchase may not have included tickets. Customers must add ticket types to cart.')
        }
        if (meta.tickets && customerEmail) {
          try {
            const ticketItems = JSON.parse(meta.tickets)
            const eventSnap = await db.collection('events').doc(eventId).get()
            const eventName = eventSnap.exists ? eventSnap.data().name : ''
            const tickets = []
            for (const { portionId, portionName, qty } of ticketItems) {
              for (let i = 0; i < (qty || 1); i++) {
                const ticketRef = await db.collection('events').doc(eventId).collection('tickets').add({
                  portionId,
                  orderId: orderRef.id,
                  customerEmail,
                  status: 'valid',
                  createdAt: FieldValue.serverTimestamp(),
                })
                tickets.push({ ticketId: ticketRef.id, portionName })
              }
            }
            if (tickets.length > 0) {
              await sendTicketEmail(eventName, customerEmail, tickets, eventId)
              console.log('Created', tickets.length, 'tickets and sent email for event', eventId)
            }
          } catch (ticketErr) {
            console.error('Ticket creation failed:', ticketErr)
          }
        }
        if (!meta.tickets && customerEmail) {
          const eventSnap = await db.collection('events').doc(eventId).get()
          const eventName = eventSnap.exists ? eventSnap.data().name : 'Event'
          await sendStoreOrderConfirmation(customerEmail, orderRef.id, items, eventName, session.amount_total || 0)
        }
      } else if (meta.type === 'contestant_signup' && meta.eventId) {
        const eventId = meta.eventId
        const signupOrder = {
          type: 'contestant_signup',
          stripeSessionId: session.id,
          contestantName: (meta.name || '').trim(),
          contestantEmail: (meta.email || '').trim(),
          amountTotal: session.amount_total || 0,
          createdAt: FieldValue.serverTimestamp(),
        }
        if (meta.userId) signupOrder.userId = meta.userId
        await db.collection('events').doc(eventId).collection('orders').add(signupOrder)
        console.log('Saved contestant signup order for event', eventId)
      } else if (meta.type === 'vote_credits' && meta.userId && (meta.totalCredits || meta.creditsToAdd)) {
        const creditsToAdd = parseInt(meta.totalCredits || meta.creditsToAdd, 10) || 0
        if (creditsToAdd > 0) {
          const paymentDoc = db.collection('voteCreditPayments').doc(session.id)
          const existing = await paymentDoc.get()
          if (existing.exists) {
            console.log('Vote credits already processed for session', session.id)
            sendOk()
            return
          }
          await db.runTransaction(async (tx) => {
            const snap = await tx.get(paymentDoc)
            if (snap.exists) return
            tx.set(paymentDoc, { userId: meta.userId, credits: creditsToAdd, processedAt: FieldValue.serverTimestamp() })
            tx.update(db.collection('users').doc(meta.userId), { voteCredits: FieldValue.increment(creditsToAdd) })
          })
          console.log('Added', creditsToAdd, 'vote credits to user', meta.userId)
        }
      } else if (meta.type === 'event_vote_credits' && meta.userId && meta.eventId && (meta.totalCredits || meta.creditsToAdd)) {
        const creditsToAdd = parseInt(meta.totalCredits || meta.creditsToAdd, 10) || 0
        if (creditsToAdd > 0) {
          const paymentDoc = db.collection('eventVoteCreditPayments').doc(session.id)
          const existing = await paymentDoc.get()
          if (existing.exists) {
            console.log('Event vote credits already processed for session', session.id)
          } else {
            const creditRef = db.collection('users').doc(meta.userId).collection('eventCredits').doc(meta.eventId)
            const amountCents = session.amount_total ?? 0
            await db.runTransaction(async (tx) => {
              const snap = await tx.get(paymentDoc)
              if (snap.exists) return
              tx.set(paymentDoc, { userId: meta.userId, eventId: meta.eventId, credits: creditsToAdd, amountCents, processedAt: FieldValue.serverTimestamp() })
              const creditSnap = await tx.get(creditRef)
              if (creditSnap.exists) {
                tx.update(creditRef, { credits: (creditSnap.data().credits || 0) + creditsToAdd, eventId: meta.eventId, updatedAt: FieldValue.serverTimestamp() })
              } else {
                tx.set(creditRef, { credits: creditsToAdd, eventId: meta.eventId, updatedAt: FieldValue.serverTimestamp() })
              }
            })
            console.log('Added', creditsToAdd, 'event vote credits to user', meta.userId, 'for event', meta.eventId)
          }
        }
      } else if (meta.type === 'marketplace_checkout' && meta.breakdown && stripe) {
        // Route net payouts to each seller; update lifetime sales for tiered fees
        let breakdown
        let baseBySeller = {}
        try {
          breakdown = JSON.parse(meta.breakdown)
          if (meta.baseBySeller) baseBySeller = JSON.parse(meta.baseBySeller)
        } catch (e) {
          console.error('marketplace_checkout: invalid breakdown', e)
          sendOk()
          return
        }
        const sessionWithPi = await stripe.checkout.sessions.retrieve(session.id, { expand: ['payment_intent'] })
        const paymentIntent = sessionWithPi.payment_intent
        const chargeId = paymentIntent?.latest_charge
        if (!chargeId) {
          console.error('marketplace_checkout: no charge found')
          sendOk()
          return
        }
      const chId = typeof chargeId === 'string' ? chargeId : chargeId?.id
      for (const [sellerId, netCents] of Object.entries(breakdown)) {
        const amt = parseInt(netCents, 10) || 0
        if (amt < 1) continue
        const userSnap = await db.collection('users').doc(sellerId).get()
        const connectId = userSnap.exists ? userSnap.data().stripeConnectAccountId : null
        if (!connectId) {
          console.warn('marketplace_checkout: seller', sellerId, 'has no Connect account, skipping transfer')
          continue
        }
        try {
          await stripe.transfers.create({
            amount: amt,
            currency: 'usd',
            destination: connectId,
            source_transaction: chId,
            metadata: { buyerId: meta.buyerId || '', type: 'marketplace_sale' },
          })
          console.log('marketplace_checkout: transferred', amt, 'cents to seller', sellerId)
        } catch (trErr) {
          console.error('marketplace_checkout: transfer failed for', sellerId, trErr.message)
        }
        const baseCents = parseInt(baseBySeller[sellerId], 10) || 0
        if (baseCents > 0) {
          await db.collection('users').doc(sellerId).update({
            marketPlaceLifetimeSalesCents: FieldValue.increment(baseCents),
          })
        }
      }
        // Parse cartItems and build order record (fetch item details BEFORE inventory deduction)
        let cartItems = []
        try {
          if (meta.cartItems) cartItems = JSON.parse(meta.cartItems)
        } catch (e) {
          console.warn('marketplace_checkout: invalid cartItems', e)
        }
        const orderItems = []
        const sellerIdsSet = new Set()
        const buyerId = meta.buyerId || ''
        const buyerEmail = (session.customer_email || session.customer_details?.email || '').trim()
        const totalCents = session.amount_total || 0
        for (const { sellerId: sid, itemId: iid, quantity: qty } of cartItems) {
          const q = parseInt(qty, 10) || 1
          if (!sid || !iid || q < 1) continue
          sellerIdsSet.add(sid)
          const storeSnap = await db.collection('users').doc(sid).collection('storeItems').doc(iid).get()
          if (storeSnap.exists) {
            const d = storeSnap.data()
            orderItems.push({
              sellerId: sid,
              itemId: iid,
              name: d.name || 'Item',
              quantity: q,
              priceCents: parseInt(d.priceCents, 10) || 0,
              shippingCents: parseInt(d.shippingCents, 10) || 0,
            })
          }
        }
        const sellerIds = [...sellerIdsSet]
        const buyerSnap = await db.collection('users').doc(buyerId).get()
        const buyerUsername = buyerSnap.exists ? (buyerSnap.data().username || 'Buyer') : 'Buyer'
        // Create marketplace order document
        const orderRef = await db.collection('marketplaceOrders').add({
          buyerId,
          buyerEmail,
          buyerUsername,
          stripeSessionId: session.id,
          totalCents,
          items: orderItems,
          sellerIds,
          createdAt: FieldValue.serverTimestamp(),
        })
        const orderId = orderRef.id
        // Notify each seller of the sale
        for (const sid of sellerIds) {
          const sellerItems = orderItems.filter((it) => it.sellerId === sid)
          const itemNames = sellerItems.map((it) => `${it.name} × ${it.quantity}`).join(', ')
          try {
            await db.collection('users').doc(sid).collection('notifications').add({
              type: 'marketplace_sale',
              orderId,
              buyerId,
              buyerUsername,
              itemNames,
              itemCount: sellerItems.reduce((sum, it) => sum + it.quantity, 0),
              read: false,
              createdAt: new Date().toISOString(),
            })
          } catch (nErr) {
            console.error('marketplace_checkout: failed to notify seller', sid, nErr.message)
          }
        }
        // Email buyer confirmation
        await sendMarketplaceOrderConfirmation(buyerEmail, orderId, orderItems, totalCents)
        // Deduct inventory from sold items; remove from store when quantity reaches 0
        for (const { sellerId: sid, itemId: iid, quantity: qty } of cartItems) {
          const q = parseInt(qty, 10) || 1
          if (!sid || !iid || q < 1) continue
          const storeRef = db.collection('users').doc(sid).collection('storeItems').doc(iid)
          const marketplaceId = `${sid}_${iid}`
          const marketplaceRef = db.collection('marketplaceItems').doc(marketplaceId)
          try {
            const storeSnap = await storeRef.get()
            if (!storeSnap.exists) continue
            const currentQty = parseInt(storeSnap.data().quantity, 10) || 1
            const newQty = Math.max(0, currentQty - q)
            if (newQty <= 0) {
              await storeRef.delete()
              await marketplaceRef.delete().catch(() => {})
              console.log('marketplace_checkout: removed sold-out item', sid, iid)
            } else {
              await storeRef.update({ quantity: newQty })
              await marketplaceRef.update({ quantity: newQty }).catch(() => {})
              console.log('marketplace_checkout: deducted', q, 'from', sid, iid, 'remaining=', newQty)
            }
          } catch (invErr) {
            console.error('marketplace_checkout: inventory update failed', sid, iid, invErr.message)
          }
        }
    }
  } else if (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
    const sub = event.data.object
    const subs = await db.collection('users').where('stripeSubscriptionId', '==', sub.id).limit(1).get()
    if (!subs.empty) {
      const userId = subs.docs[0].id
      const access = sub.status === 'active' ? 'paid' : null
      await db.collection('users').doc(userId).update({
        directorAccess: access,
        stripeSubscriptionStatus: sub.status,
      })
    }
  }

    if (event.type === 'charge.dispute.created' || event.type === 'charge.dispute.updated') {
      const dispute = event.data.object
      const chargeId = dispute.charge
      const reason = dispute.reason || 'unknown'
      const amount = dispute.amount
      const status = dispute.status
      try {
        await db.collection('chargebackDisputes').add({
          disputeId: dispute.id,
          chargeId,
          reason,
          amount,
          status,
          eventType: event.type,
          receivedAt: FieldValue.serverTimestamp(),
          raw: JSON.stringify({ id: dispute.id, reason, status, evidence_details: dispute.evidence_details }),
        })
        console.log('charge.dispute logged:', dispute.id, 'reason=', reason, 'status=', status)
        if (resendSupportTo && resend && (event.type === 'charge.dispute.created' || status === 'warning_needs_response')) {
          await resend.emails.send({
            from: resendFrom,
            to: [resendSupportTo],
            subject: `[Crown Hub] Chargeback dispute: ${dispute.id} (${reason})`,
            html: `
              <p>A payment dispute has been ${event.type === 'charge.dispute.created' ? 'opened' : 'updated'}.</p>
              <p><strong>Dispute ID:</strong> ${escapeHtml(dispute.id)}</p>
              <p><strong>Charge:</strong> ${escapeHtml(String(chargeId))}</p>
              <p><strong>Reason:</strong> ${escapeHtml(reason)}</p>
              <p><strong>Amount:</strong> $${((amount || 0) / 100).toFixed(2)}</p>
              <p><strong>Status:</strong> ${escapeHtml(status)}</p>
              <p>Respond in <a href="https://dashboard.stripe.com/disputes">Stripe Dashboard</a> before the deadline.</p>
              <p>— Crown Hub</p>
            `,
          })
        }
      } catch (disputeErr) {
        console.error('Failed to log/alert dispute:', disputeErr.message)
      }
    }

  sendOk()
  } catch (err) {
    console.error('Stripe webhook processing error:', err?.message || err, err?.stack)
    sendOk()
  }
}

exports.stripeWebhook = functions.https.onRequest(handleStripeWebhook)

/**
 * Increment view count for a marketplace item. Callable by any authenticated user.
 */
exports.incrementMarketplaceView = functions.https.onCall(async (data, context) => {
  if (!context.auth) return
  const { marketplaceId } = data || {}
  if (!marketplaceId || typeof marketplaceId !== 'string') return
  const db = admin.firestore()
  const ref = db.collection('marketplaceItems').doc(marketplaceId)
  const snap = await ref.get()
  if (snap.exists) await ref.update({ viewCount: FieldValue.increment(1) })
  else await ref.set({ viewCount: 1 }, { merge: true })
  return { ok: true }
})

/**
 * Director digest: daily 8am email with new contestants, orders, pending actions.
 */
exports.directorDigest = functions.pubsub.schedule('0 8 * * *').onRun(async () => {
  const db = admin.firestore()
  if (!resend) {
    console.log('Director digest skipped: Resend not configured')
    return null
  }
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const since = yesterday.toISOString()

  const directorsSnap = await db.collection('users').where('role', '==', 'director').get()
  for (const dirDoc of directorsSnap.docs) {
    const director = dirDoc.data()
    const email = (director.email || '').trim()
    if (!email || !email.includes('@')) continue

    const directorId = dirDoc.id
    const eventsSnap = await db.collection('events').where('directorId', '==', directorId).get()
    const sections = []

    for (const evDoc of eventsSnap.docs) {
      const ev = evDoc.data()
      const eventName = ev.name || 'Event'

      const [contestantsSnap, ordersSnap, bookingsSnap] = await Promise.all([
        db.collection('events').doc(evDoc.id).collection('contestants').where('createdAt', '>=', since).get(),
        db.collection('events').doc(evDoc.id).collection('orders').where('createdAt', '>=', since).get(),
        db.collection('vendorBookings').where('vendorId', '==', directorId).where('status', '==', 'pending').get(),
      ])

      const newContestants = contestantsSnap.size
      const newOrders = ordersSnap.size
      const pendingBookings = bookingsSnap.size

      if (newContestants > 0 || newOrders > 0 || pendingBookings > 0) {
        const parts = []
        if (newContestants > 0) parts.push(`${newContestants} new contestant(s)`)
        if (newOrders > 0) parts.push(`${newOrders} new order(s)`)
        if (pendingBookings > 0) parts.push(`${pendingBookings} pending booking(s)`)
        sections.push(`<strong>${escapeHtml(eventName)}</strong>: ${parts.join(', ')}`)
      }
    }

    if (sections.length === 0) continue

    const html = `
      <p>Hi ${escapeHtml((director.username || director.firstName || 'Director').split(' ')[0])},</p>
      <p>Your daily Crown Hub digest:</p>
      <ul>${sections.map((s) => `<li>${s}</li>`).join('')}</ul>
      <p><a href="https://crown-hub-586a9.web.app/director">Go to Director dashboard</a></p>
      <p>— Crown Hub</p>
    `
    try {
      await resend.emails.send({
        from: resendFrom,
        to: [email],
        subject: 'Crown Hub — Daily digest',
        html,
      })
      console.log('Sent director digest to', email)
    } catch (err) {
      console.error('Director digest failed for', email, err.message)
    }
  }
  return null
})

/**
 * When a notification is created: email buyer for booking_status; send FCM push for all types.
 */
exports.onNotificationCreated = functions.firestore
  .document('users/{userId}/notifications/{notifId}')
  .onCreate(async (snap, context) => {
    const data = snap.data()
    const userId = context.params.userId
    const db = admin.firestore()

    if (data.type === 'booking_status') {
      const userSnap = await db.collection('users').doc(userId).get()
      const email = userSnap.exists ? (userSnap.data().email || '').trim() : null
      if (email && email.includes('@')) {
        const slotTime = [data.slotStart, data.slotEnd].filter(Boolean).join('–')
        await sendBookingStatusEmail(email, data.status, data.vendorUsername, data.itemName, data.slotDate, slotTime)
      }
    }

    // Send FCM push
    const tokensSnap = await db.collection('users').doc(userId).collection('fcmTokens').get()
    const tokens = tokensSnap.docs.map((d) => d.data().token).filter(Boolean)
    if (tokens.length === 0) return

    let title = 'Crown Hub'
    let body = 'You have a new notification.'
    if (data.type === 'booking_status') {
      const action = data.status === 'accepted' ? 'accepted' : 'declined'
      title = `Booking ${action}`
      body = `@${data.vendorUsername || 'Vendor'} ${action} your booking for ${data.itemName || 'Service'}`
    } else if (data.type === 'marketplace_sale') {
      title = 'New sale'
      body = `${data.itemNames || 'Items'} purchased by @${data.buyerUsername || 'Buyer'}`
    }

    const invalids = []
    for (const token of tokens) {
      try {
        await admin.messaging().send({
          token,
          notification: { title, body },
          webpush: {
            fcmOptions: { link: 'https://crown-hub-586a9.web.app/user/notifications' },
          },
        })
      } catch (e) {
        if (e.code === 'messaging/invalid-registration-token' || e.code === 'messaging/registration-token-not-registered') {
          invalids.push(token)
        }
      }
    }
    for (const token of invalids) {
      const doomed = tokensSnap.docs.find((d) => d.data().token === token)
      if (doomed) await doomed.ref.delete().catch(() => {})
    }
  })

/**
 * Save user votes and deduct vote credits. Credits are consumed when votes exceed the free votes per event.
 * data: { eventId, contestantVotes: { contestantId: count } }
 */
exports.saveUserVotes = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, contestantVotes } = data || {}
  if (!eventId || typeof contestantVotes !== 'object') {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and contestantVotes required.')
  }

  const db = admin.firestore()
  const userId = context.auth.uid

  const eventSnap = await db.collection('events').doc(eventId).get()
  if (!eventSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Event not found.')
  }
  const votesPerUser = eventSnap.data().votesPerUser ?? 5

  const [userSnap, voteSnap] = await Promise.all([
    db.collection('users').doc(userId).get(),
    db.collection('events').doc(eventId).collection('userVotes').doc(userId).get(),
  ])
  const voteCredits = userSnap.exists ? (userSnap.data().voteCredits || 0) : 0
  const previousCreditsUsed = voteSnap.exists ? (voteSnap.data().creditsUsed || 0) : 0

  const totalCast = Object.values(contestantVotes).reduce((s, n) => s + (parseInt(n, 10) || 0), 0)
  const creditsUsed = Math.max(0, totalCast - votesPerUser)
  const delta = creditsUsed - previousCreditsUsed

  if (delta > 0 && voteCredits < delta) {
    throw new functions.https.HttpsError(
      'failed-precondition',
      `Not enough vote credits. You need ${delta} more credits for these votes.`
    )
  }

  const batch = db.batch()

  const userVotesRef = db.collection('events').doc(eventId).collection('userVotes').doc(userId)
  batch.set(userVotesRef, {
    userId,
    contestantVotes,
    creditsUsed,
    updatedAt: new Date().toISOString(),
  }, { merge: true })

  if (delta !== 0) {
    const userRef = db.collection('users').doc(userId)
    batch.update(userRef, { voteCredits: FieldValue.increment(-delta) })
  }

  await batch.commit()

  const newVoteCredits = Math.max(0, voteCredits - delta)
  return { success: true, voteCredits: newVoteCredits }
})

/**
 * Save user votes and deduct vote credits. Credits used = votes beyond free (votesPerUser).
 * data: { eventId, contestantVotes: { contestantId: count } }
 */
exports.saveUserVotes = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, contestantVotes } = data || {}
  if (!eventId || !contestantVotes || typeof contestantVotes !== 'object') {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and contestantVotes required.')
  }
  const userId = context.auth.uid
  const db = admin.firestore()

  const totalCast = Object.values(contestantVotes).reduce((s, n) => s + (parseInt(n, 10) || 0), 0)
  if (totalCast < 0) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid votes.')
  }

  const [eventSnap, userSnap, voteSnap] = await Promise.all([
    db.collection('events').doc(eventId).get(),
    db.collection('users').doc(userId).get(),
    db.collection('events').doc(eventId).collection('userVotes').doc(userId).get(),
  ])
  if (!eventSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Event not found.')
  }
  const votesPerUser = eventSnap.data().votesPerUser ?? 5
  const voteCredits = userSnap.exists ? (userSnap.data().voteCredits || 0) : 0
  const previousCreditsUsed = voteSnap.exists ? (voteSnap.data().creditsUsed || 0) : 0

  const creditsUsed = Math.max(0, totalCast - votesPerUser)
  const delta = creditsUsed - previousCreditsUsed
  if (delta > 0 && voteCredits < delta) {
    throw new functions.https.HttpsError(
      'resource-exhausted',
      `Not enough vote credits. Need ${delta} more. You have ${voteCredits}.`
    )
  }

  await db.collection('events').doc(eventId).collection('userVotes').doc(userId).set({
    userId,
    contestantVotes,
    creditsUsed,
    updatedAt: new Date().toISOString(),
  }, { merge: true })

  if (delta !== 0) {
    await db.collection('users').doc(userId).update({
      voteCredits: FieldValue.increment(-delta),
    })
  }

  const newCredits = voteCredits - delta
  return { success: true, voteCredits: Math.max(0, newCredits) }
})

/**
 * Save user votes and deduct vote credits when votes exceed free allotment.
 * data: { eventId, contestantVotes: { contestantId: count } }
 * Free votes (votesPerUser) are used first; any votes beyond that deduct from voteCredits.
 */
exports.saveUserVotes = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, contestantVotes } = data || {}
  if (!eventId || !contestantVotes || typeof contestantVotes !== 'object') {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and contestantVotes required.')
  }
  const userId = context.auth.uid
  const db = admin.firestore()

  const totalCast = Object.values(contestantVotes).reduce((s, n) => s + (parseInt(n, 10) || 0), 0)
  const eventSnap = await db.collection('events').doc(eventId).get()
  if (!eventSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Event not found.')
  }
  const votesPerUser = eventSnap.data().votesPerUser ?? 5
  const creditsUsed = Math.max(0, totalCast - votesPerUser)

  const [userSnap, voteSnap] = await Promise.all([
    db.collection('users').doc(userId).get(),
    db.collection('events').doc(eventId).collection('userVotes').doc(userId).get(),
  ])
  const currentCredits = userSnap.exists ? (userSnap.data().voteCredits || 0) : 0
  const previousCreditsUsed = voteSnap.exists ? (voteSnap.data().creditsUsed || 0) : 0
  const delta = creditsUsed - previousCreditsUsed

  if (delta > 0 && currentCredits < delta) {
    throw new functions.https.HttpsError(
      'failed-precondition',
      `Not enough vote credits. You need ${delta} more. You have ${currentCredits}.`
    )
  }

  await db.collection('events').doc(eventId).collection('userVotes').doc(userId).set(
    {
      userId,
      contestantVotes,
      creditsUsed,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  )

  if (delta !== 0) {
    await db.collection('users').doc(userId).update({
      voteCredits: FieldValue.increment(-delta),
    })
  }

  const newCredits = currentCredits - delta
  return { success: true, voteCredits: newCredits }
})

/**
 * Save user votes and deduct vote credits. Credits are consumed when votes exceed free votes per event.
 * data: { eventId, contestantVotes: { contestantId: count } }
 */
exports.saveUserVotes = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, contestantVotes } = data || {}
  if (!eventId || !contestantVotes || typeof contestantVotes !== 'object') {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and contestantVotes required.')
  }
  const userId = context.auth.uid
  const db = admin.firestore()

  const eventSnap = await db.collection('events').doc(eventId).get()
  if (!eventSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Event not found.')
  }
  const votesPerUser = eventSnap.data().votesPerUser ?? 5

  const totalCast = Object.values(contestantVotes).reduce((s, n) => s + (parseInt(n, 10) || 0), 0)
  const creditsUsed = Math.max(0, totalCast - votesPerUser)

  const [userVotesSnap, userSnap] = await Promise.all([
    db.collection('events').doc(eventId).collection('userVotes').doc(userId).get(),
    db.collection('users').doc(userId).get(),
  ])
  const previousCreditsUsed = userVotesSnap.exists ? (userVotesSnap.data().creditsUsed || 0) : 0
  const currentVoteCredits = userSnap.exists ? (userSnap.data().voteCredits || 0) : 0
  const delta = creditsUsed - previousCreditsUsed

  if (delta > currentVoteCredits) {
    throw new functions.https.HttpsError(
      'failed-precondition',
      `Not enough vote credits. Need ${delta} more. You have ${currentVoteCredits}.`
    )
  }

  const batch = db.batch()
  const userVotesRef = db.collection('events').doc(eventId).collection('userVotes').doc(userId)
  batch.set(userVotesRef, {
    userId,
    contestantVotes,
    creditsUsed,
    updatedAt: new Date().toISOString(),
  }, { merge: true })

  if (delta !== 0) {
    const userRef = db.collection('users').doc(userId)
    batch.update(userRef, { voteCredits: FieldValue.increment(-delta) })
  }

  await batch.commit()
  const newCredits = delta !== 0 ? Math.max(0, currentVoteCredits - delta) : currentVoteCredits
  return { success: true, voteCredits: newCredits }
})

/**
 * Save user votes and deduct vote credits. Credits used = votes cast beyond free (votesPerUser).
 * data: { eventId, contestantVotes: { contestantId: count } }
 */
exports.saveUserVotes = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, contestantVotes } = data || {}
  if (!eventId || !contestantVotes || typeof contestantVotes !== 'object') {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and contestantVotes required.')
  }

  const userId = context.auth.uid
  const db = admin.firestore()

  const [eventSnap, userSnap, voteSnap] = await Promise.all([
    db.collection('events').doc(eventId).get(),
    db.collection('users').doc(userId).get(),
    db.collection('events').doc(eventId).collection('userVotes').doc(userId).get(),
  ])

  if (!eventSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Event not found.')
  }

  const votesPerUser = eventSnap.data().votesPerUser ?? 5
  const voteCredits = userSnap.exists ? (userSnap.data().voteCredits || 0) : 0
  const previousCreditsUsed = voteSnap.exists ? (voteSnap.data().creditsUsed || 0) : 0

  let totalCast = 0
  for (const count of Object.values(contestantVotes)) {
    totalCast += parseInt(count, 10) || 0
  }

  const creditsUsed = Math.max(0, totalCast - votesPerUser)
  const delta = creditsUsed - previousCreditsUsed

  if (delta > voteCredits) {
    throw new functions.https.HttpsError(
      'resource-exhausted',
      `Not enough vote credits. You need ${delta} more credits. You have ${voteCredits}.`
    )
  }

  await db.collection('events').doc(eventId).collection('userVotes').doc(userId).set({
    userId,
    contestantVotes,
    creditsUsed,
    updatedAt: new Date().toISOString(),
  }, { merge: true })

  if (delta !== 0) {
    await db.collection('users').doc(userId).update({
      voteCredits: FieldValue.increment(-delta),
    })
  }

  const newCredits = voteCredits - delta
  return { success: true, voteCredits: newCredits   }
})

/**
 * Save user votes and deduct vote credits. Free votes (votesPerUser) are used first; excess deducts from voteCredits.
 * data: { eventId, contestantVotes: { contestantId: count } }
 */
exports.saveUserVotes = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, contestantVotes, userAgent: clientUserAgent } = data || {}
  if (!eventId || !contestantVotes || typeof contestantVotes !== 'object') {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and contestantVotes required.')
  }
  const userId = context.auth.uid
  const db = admin.firestore()

  const [eventSnap, userSnap, voteSnap] = await Promise.all([
    db.collection('events').doc(eventId).get(),
    db.collection('users').doc(userId).get(),
    db.collection('events').doc(eventId).collection('userVotes').doc(userId).get(),
  ])
  if (!eventSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Event not found.')
  }
  const event = eventSnap.data()
  const votesPerUser = event.votesPerUser ?? 5
  const previousCreditsUsed = voteSnap.exists ? (voteSnap.data().creditsUsed || 0) : 0

  const totalCast = Object.values(contestantVotes).reduce((s, n) => s + (parseInt(n, 10) || 0), 0)
  const creditsUsed = Math.max(0, totalCast - votesPerUser)
  const delta = creditsUsed - previousCreditsUsed

  const useEventCredits = !!event.votingEnabled
  let voteCredits = 0
  if (useEventCredits) {
    const credSnap = await db.collection('users').doc(userId).collection('eventCredits').doc(eventId).get()
    voteCredits = credSnap.exists ? (credSnap.data().credits || 0) : 0
  } else {
    voteCredits = userSnap.exists ? (userSnap.data().voteCredits || 0) : 0
  }

  if (!event.votingEnabled && delta > 0) {
    throw new functions.https.HttpsError('failed-precondition', 'Voting is not enabled for this event.')
  }
  if (delta > 0 && voteCredits < delta) {
    throw new functions.https.HttpsError(
      'failed-precondition',
      `Not enough vote credits. You need ${delta} more (you have ${voteCredits}).`
    )
  }

  await db.collection('events').doc(eventId).collection('userVotes').doc(userId).set({
    userId,
    contestantVotes,
    creditsUsed,
    updatedAt: new Date().toISOString(),
  }, { merge: true })

  if (delta !== 0) {
    if (useEventCredits) {
      const credRef = db.collection('users').doc(userId).collection('eventCredits').doc(eventId)
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(credRef)
        const current = snap.exists ? (snap.data().credits || 0) : 0
        const next = Math.max(0, current - delta)
        if (next > 0) {
          tx.update(credRef, { credits: next, eventId, updatedAt: FieldValue.serverTimestamp() })
        } else {
          tx.delete(credRef)
        }
      })
    } else {
      await db.collection('users').doc(userId).update({
        voteCredits: FieldValue.increment(-delta),
      })
    }
  }

  if (delta > 0) {
    const req = context.rawRequest
    const forwarded = req?.headers?.['x-forwarded-for']
    const ipAddress = (typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : null) || req?.connection?.remoteAddress || ''
    const userAgent = req?.headers?.['user-agent'] || clientUserAgent || ''
    const userEmail = (userSnap.exists ? userSnap.data().email : null) || context.auth?.token?.email || ''
    const contestantIds = Object.keys(contestantVotes).filter((id) => (parseInt(contestantVotes[id], 10) || 0) > 0)
    let contestantNames = []
    if (contestantIds.length > 0) {
      const contestantSnaps = await Promise.all(
        contestantIds.map((cid) => db.collection('events').doc(eventId).collection('contestants').doc(cid).get())
      )
      contestantNames = contestantSnaps
        .map((s) => (s.exists ? [s.data().firstName || '', s.data().lastName || ''].filter(Boolean).join(' ') || s.id : s.id))
        .filter(Boolean)
    }
    const timestamp = new Date()
    await db.collection('voteCreditLogs').add({
      userId,
      userEmail,
      ipAddress,
      creditsPurchased: voteCredits,
      creditsApplied: delta,
      contestantNames: contestantNames.length ? contestantNames.join(', ') : '',
      eventId,
      eventName: event.name || '',
      timestamp: timestamp.toISOString(),
      device: userAgent,
    })
  }

  const newCredits = voteCredits - delta
  if (useEventCredits) {
    return { success: true, eventCredits: Math.max(0, newCredits) }
  }
  return { success: true, voteCredits: Math.max(0, newCredits) }
})

/**
 * Reset paid_one_time slot after director finishes an event.
 * Sets directorAccess to null so they must pay again to create another event.
 */
exports.resetPaidOneTimeAfterFinish = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const uid = context.auth.uid
  const db = admin.firestore()
  const userSnap = await db.collection('users').doc(uid).get()
  const userData = userSnap.exists ? userSnap.data() : {}
  if (userData.directorAccess !== 'paid_one_time') {
    return { reset: false }
  }
  await db.collection('users').doc(uid).update({ directorAccess: null })
  console.log('Reset paid_one_time for user', uid, '- must pay again for next event')
  return { reset: true }
})

/**
 * Expire event credits when director finishes event. Deletes all users' eventCredits for this event.
 * data: { eventId }
 */
exports.expireEventCredits = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId } = data || {}
  if (!eventId) {
    throw new functions.https.HttpsError('invalid-argument', 'eventId required.')
  }
  const db = admin.firestore()
  const eventSnap = await db.collection('events').doc(eventId).get()
  if (!eventSnap.exists) {
    return { expired: 0 }
  }
  if (eventSnap.data().directorId !== context.auth.uid) {
    throw new functions.https.HttpsError('permission-denied', 'Only the event director can expire credits.')
  }
  const snap = await db.collectionGroup('eventCredits').where('eventId', '==', eventId).get()
  const batch = db.batch()
  for (const d of snap.docs) {
    batch.delete(d.ref)
  }
  if (snap.size > 0) {
    await batch.commit()
    console.log('Expired', snap.size, 'event credit records for event', eventId)
  }
  return { expired: snap.size }
})

/**
 * Cancel director's monthly subscription at end of billing period.
 * Director keeps access until current_period_end (typically ~30 days after last payment).
 */
exports.cancelDirectorSubscription = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  if (!stripe) {
    throw new functions.https.HttpsError('failed-precondition', 'Billing is not configured.')
  }
  const uid = context.auth.uid
  const db = admin.firestore()
  const userSnap = await db.collection('users').doc(uid).get()
  const userData = userSnap.exists ? userSnap.data() : {}
  const subId = userData.stripeSubscriptionId
  if (!subId || userData.directorAccess !== 'paid') {
    throw new functions.https.HttpsError('failed-precondition', 'No active subscription to cancel.')
  }
  try {
    await stripe.subscriptions.update(subId, { cancel_at_period_end: true })
    await db.collection('users').doc(uid).update({
      stripeSubscriptionCancelAtPeriodEnd: true,
    })
    console.log('Director', uid, 'subscription will cancel at period end')
    return { success: true }
  } catch (err) {
    console.error('cancelDirectorSubscription error:', err)
    throw new functions.https.HttpsError('internal', err.message || 'Could not cancel subscription.')
  }
})

/**
 * Send support request from director. Emails to configured support address.
 * data: { name, email, message }
 */
exports.sendSupportRequest = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const supportTo = resendSupportTo || process.env.RESEND_SUPPORT_TO
  if (!resend || !supportTo || !supportTo.includes('@')) {
    throw new functions.https.HttpsError('failed-precondition', 'Support email is not configured. Please contact your administrator.')
  }
  const { name, email, message } = data || {}
  const fromName = (name || '').trim() || 'Director'
  const fromEmail = (email || context.auth.token?.email || '').trim()
  const body = (message || '').trim()
  if (!body) {
    throw new functions.https.HttpsError('invalid-argument', 'Message is required.')
  }
  if (!fromEmail || !fromEmail.includes('@')) {
    throw new functions.https.HttpsError('invalid-argument', 'Valid email is required.')
  }
  try {
    await resend.emails.send({
      from: resendFrom,
      to: [supportTo],
      replyTo: fromEmail,
      subject: `Crown Hub Support: ${fromName}`,
      html: `
        <p><strong>From:</strong> ${escapeHtml(fromName)} &lt;${escapeHtml(fromEmail)}&gt;</p>
        <p><strong>User ID:</strong> ${escapeHtml(context.auth.uid)}</p>
        <hr />
        <p>${escapeHtml(body).replace(/\n/g, '<br />')}</p>
        <hr />
        <p><em>Sent via Crown Hub Contact Support</em></p>
      `,
    })
    console.log('Support request sent from', fromEmail, 'to', supportTo)
    return { success: true }
  } catch (err) {
    console.error('sendSupportRequest error:', err)
    throw new functions.https.HttpsError('internal', err.message || 'Could not send message.')
  }
})

/**
 * Create event — enforces billing limits. paid_one_time can create only when they have 0 events.
 * data: { name, date, location, schedule }
 */
exports.createEvent = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const uid = context.auth.uid
  const db = admin.firestore()

  const userSnap = await db.collection('users').doc(uid).get()
  const userData = userSnap.exists ? userSnap.data() : {}
  if (userData.role !== 'director') {
    throw new functions.https.HttpsError('permission-denied', 'Only directors can create events.')
  }

  const access = userData.directorAccess
  if (access === 'free' || access === 'paid') {
    // Admin-granted free and paid = full features (unlimited events)
  } else if (access === 'paid_one_time') {
    const eventsSnap = await db.collection('events').where('directorId', '==', uid).get()
    const count = eventsSnap.docs.filter((d) => !d.data().disabled).length
    if (count >= 1) {
      throw new functions.https.HttpsError('failed-precondition', 'Pay-per-event allows one event. Upgrade to monthly for unlimited events.')
    }
  } else {
    // null, undefined, or other = no access
    throw new functions.https.HttpsError('failed-precondition', 'Upgrade to create events.')
  }

  const { name, date, location, schedule } = data || {}
  if (!name || typeof name !== 'string' || !name.trim()) {
    throw new functions.https.HttpsError('invalid-argument', 'Event name is required.')
  }

  const ref = await db.collection('events').add({
    name: (name || '').trim(),
    date: date || '',
    location: (location || '').trim(),
    schedule: (schedule || '').trim(),
    directorId: uid,
    createdAt: new Date().toISOString(),
  })
  return { eventId: ref.id }
})

// Judge station: director generates link, station registers with anon auth
// Station links do not expire

/**
 * Director generates a station link for a judge. Returns URL with one-time token.
 */
exports.generateStationLink = functions.https.onCall(async (data, context) => {
  try {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
    }
    const { eventId, judgeId } = data || {}
    if (!eventId || !judgeId) {
      throw new functions.https.HttpsError('invalid-argument', 'eventId and judgeId required.')
    }
    const db = admin.firestore()
    const eventSnap = await db.collection('events').doc(eventId).get()
    if (!eventSnap.exists) {
      throw new functions.https.HttpsError('not-found', 'Event not found.')
    }
    if (eventSnap.data().directorId !== context.auth.uid) {
      throw new functions.https.HttpsError('permission-denied', 'Only the event director can generate station links.')
    }
    const judgeSnap = await db.collection('events').doc(eventId).collection('judges').doc(judgeId).get()
    if (!judgeSnap.exists) {
      throw new functions.https.HttpsError('not-found', 'Judge not found.')
    }
    const tokenId = db.collection('stationTokens').doc().id
    await db.collection('stationTokens').doc(tokenId).set({
      eventId,
      judgeId,
      createdAt: FieldValue.serverTimestamp(),
    })
    const origin = data.origin || 'https://crown-hub-586a9.web.app'
    const url = `${origin}/station/event/${eventId}/judge/${judgeId}?t=${tokenId}`
    return { url, tokenId }
  } catch (err) {
    if (err instanceof functions.https.HttpsError) throw err
    console.error('generateStationLink error:', err)
    throw new functions.https.HttpsError('internal', err.message || 'Could not generate link.')
  }
})

/**
 * Send judge station link via SMS. Director only. Requires Twilio config.
 * data: { eventId, judgeId, phoneNumber }
 */
exports.sendStationLinkSms = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, judgeId, phoneNumber } = data || {}
  if (!eventId || !judgeId || !phoneNumber) {
    throw new functions.https.HttpsError('invalid-argument', 'eventId, judgeId, and phoneNumber required.')
  }
  const phone = String(phoneNumber).trim().replace(/\D/g, '')
  if (phone.length < 10) {
    throw new functions.https.HttpsError('invalid-argument', 'Valid phone number required.')
  }
  if (!twilio) {
    throw new functions.https.HttpsError('failed-precondition', 'SMS not configured. Set twilio.account_sid, twilio.auth_token, twilio.from_number.')
  }
  const db = admin.firestore()
  const eventSnap = await db.collection('events').doc(eventId).get()
  if (!eventSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Event not found.')
  }
  if (eventSnap.data().directorId !== context.auth.uid) {
    throw new functions.https.HttpsError('permission-denied', 'Only the event director can send station links.')
  }
  const judgeSnap = await db.collection('events').doc(eventId).collection('judges').doc(judgeId).get()
  if (!judgeSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Judge not found.')
  }
  const tokenId = db.collection('stationTokens').doc().id
  await db.collection('stationTokens').doc(tokenId).set({
    eventId,
    judgeId,
    createdAt: FieldValue.serverTimestamp(),
  })
  const appUrlVal = appUrl || 'https://crown-hub-586a9.web.app'
  const origin = appUrlVal.replace(/\/$/, '')
  const url = `${origin}/station/event/${eventId}/judge/${judgeId}?t=${tokenId}`
  const judgeName = judgeSnap.data().name || 'Judge'
  const eventName = eventSnap.data().name || 'Event'
  const toNumber = phone.length === 10 ? `+1${phone}` : phone.startsWith('+') ? phone : `+${phone}`
  try {
    await twilio.messages.create({
      body: `Crown Hub judge station link for ${eventName} (${judgeName}): ${url}`,
      from: twilioFromNumber,
      to: toNumber,
    })
    return { success: true }
  } catch (err) {
    console.error('sendStationLinkSms error:', err)
    throw new functions.https.HttpsError('internal', err.message || 'Could not send SMS.')
  }
})

/**
 * Station registers with token. Caller must be authenticated (anon ok).
 * Links anon UID to eventId+judgeId for Firestore write rules.
 */
exports.registerStation = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Sign in required.')
  }
  const tokenId = (data && data.token) || ''
  if (!tokenId) {
    throw new functions.https.HttpsError('invalid-argument', 'Token required.')
  }
  const db = admin.firestore()
  const tokenSnap = await db.collection('stationTokens').doc(tokenId).get()
  if (!tokenSnap.exists) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid or expired link. Ask the director for a new one.')
  }
  const { eventId, judgeId } = tokenSnap.data()
  // Station links are reusable — do not delete token so judges can reopen after breaks
  await db.collection('eventStations').doc(eventId).collection('judges').doc(judgeId).set({
    anonUid: context.auth.uid,
    registeredAt: FieldValue.serverTimestamp(),
  })
  // Denormalized for Firestore rules (contestant reads): station UIDs cannot use isStationJudge(eventId, judgeId) on collection queries
  await db.collection('stationJudgeAnonIndex').doc(context.auth.uid).collection('events').doc(eventId).set({
    judgeId,
    registeredAt: FieldValue.serverTimestamp(),
  })
  return { eventId, judgeId }
})

// Stripe Connect: directors receive payments directly

/**
 * Create Stripe Connect Express account for director (or return existing).
 * Stores stripeConnectAccountId on user doc.
 */
exports.createConnectAccount = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  if (!stripe) {
    throw new functions.https.HttpsError('failed-precondition', 'Stripe is not configured.')
  }
  const db = admin.firestore()
  const userId = context.auth.uid
  const userSnap = await db.collection('users').doc(userId).get()
  const userData = userSnap.exists ? userSnap.data() : {}
  if (userData.role !== 'director' && userData.role !== 'user') {
    throw new functions.https.HttpsError('permission-denied', 'Only directors and marketplace sellers can connect Stripe.')
  }

  let accountId = userData.stripeConnectAccountId
  if (accountId) {
    return { accountId, isNew: false }
  }

  try {
    const email = context.auth.token?.email
    const account = await stripe.accounts.create({
      type: 'express',
      country: data.country || 'US',
      email: email || undefined,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
      metadata: { userId },
    })
    accountId = account.id
    await db.collection('users').doc(userId).update({
      stripeConnectAccountId: accountId,
    })
    return { accountId, isNew: true }
  } catch (err) {
    console.error('createConnectAccount error:', err)
    throw new functions.https.HttpsError('internal', err.message || 'Could not create Connect account.')
  }
})

/**
 * Create Stripe Connect account link for onboarding or dashboard.
 * data.type: 'account_onboarding' | 'account_update'
 */
exports.createAccountLink = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  if (!stripe) {
    throw new functions.https.HttpsError('failed-precondition', 'Stripe is not configured.')
  }
  const db = admin.firestore()
  const userId = context.auth.uid
  const userSnap = await db.collection('users').doc(userId).get()
  const userData = userSnap.exists ? userSnap.data() : {}
  const accountId = userData.stripeConnectAccountId
  if (!accountId) {
    throw new functions.https.HttpsError('failed-precondition', 'Connect Stripe first.')
  }

  const origin = data.origin || 'https://crown-hub-586a9.web.app'
  const returnPath = data.returnPath || '/director'
  const returnUrl = `${origin}${returnPath}?stripe=success`
  const refreshUrl = `${origin}${returnPath}?stripe=refresh`

  try {
    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: refreshUrl,
      return_url: returnUrl,
      type: data.type === 'account_update' ? 'account_update' : 'account_onboarding',
    })
    return { url: accountLink.url }
  } catch (err) {
    console.error('createAccountLink error:', err)
    throw new functions.https.HttpsError('internal', err.message || 'Could not create account link.')
  }
})

/**
 * Create Stripe Checkout session for event store (merchandise).
 * Public callable — no auth required. Payments go to director via Connect.
 * data: { eventId, items: [{ productId, quantity }], customerEmail, origin }
 */
exports.createStoreCheckout = functions.https.onCall(async (data, context) => {
  if (!stripe) {
    throw new functions.https.HttpsError('failed-precondition', 'Store checkout is not configured.')
  }
  const { eventId, items, customerEmail, origin } = data || {}
  if (!eventId || !Array.isArray(items) || items.length === 0) {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and items required.')
  }
  const email = (customerEmail || '').trim()
  if (!email || !email.includes('@')) {
    throw new functions.https.HttpsError('invalid-argument', 'Valid customer email required.')
  }

  const db = admin.firestore()
  const eventSnap = await db.collection('events').doc(eventId).get()
  if (!eventSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Event not found.')
  }
  const eventData = eventSnap.data()
  if (!eventData.publicStoreEnabled) {
    throw new functions.https.HttpsError('failed-precondition', 'Store is not enabled for this event.')
  }
  const directorId = eventData.directorId
  if (!directorId) {
    throw new functions.https.HttpsError('failed-precondition', 'Event has no director.')
  }

  const userSnap = await db.collection('users').doc(directorId).get()
  const connectAccountId = userSnap.exists ? userSnap.data().stripeConnectAccountId : null
  if (!connectAccountId) {
    throw new functions.https.HttpsError('failed-precondition', 'Director has not connected Stripe.')
  }

  const base = origin || 'https://crown-hub-586a9.web.app'
  const successUrl = `${base}/e/${eventId}?checkout=success&session_id={CHECKOUT_SESSION_ID}`
  const cancelUrl = `${base}/e/${eventId}?checkout=cancelled`

  const lineItems = []
  const ticketItems = []
  for (const it of items) {
    const { productId, serviceId, portionId, quantity } = it
    const qty = Math.min(parseInt(quantity, 10) || 1, 99)
    if (qty < 1) continue

    if (productId) {
      const productSnap = await db.collection('events').doc(eventId).collection('products').doc(productId).get()
      if (!productSnap.exists) continue
      const p = productSnap.data()
      const price = parseInt(p.price, 10) || 0
      if (price <= 0) continue
      lineItems.push({
        price_data: {
          currency: 'usd',
          unit_amount: price,
          product_data: {
            name: (p.name || 'Product').substring(0, 500),
            description: (p.description || '').substring(0, 500) || undefined,
            images: p.imageUrl ? [p.imageUrl] : undefined,
          },
        },
        quantity: qty,
      })
    } else if (serviceId) {
      const serviceSnap = await db.collection('events').doc(eventId).collection('services').doc(serviceId).get()
      if (!serviceSnap.exists) continue
      const s = serviceSnap.data()
      const price = parseInt(s.price, 10) || 0
      if (price <= 0) continue
      lineItems.push({
        price_data: {
          currency: 'usd',
          unit_amount: price,
          product_data: {
            name: (s.name || 'Service').substring(0, 500),
            description: (s.description || '').substring(0, 500) || undefined,
          },
        },
        quantity: qty,
      })
    } else if (portionId) {
      const portionSnap = await db.collection('events').doc(eventId).collection('ticketedPortions').doc(portionId).get()
      if (!portionSnap.exists) continue
      const pt = portionSnap.data()
      const price = parseInt(pt.price, 10) || 0
      if (price <= 0) continue
      lineItems.push({
        price_data: {
          currency: 'usd',
          unit_amount: price,
          product_data: {
            name: (pt.name || 'Ticket').substring(0, 500),
            description: pt.dateTime ? `Date: ${new Date(pt.dateTime).toLocaleString()}` : 'Event ticket',
          },
        },
        quantity: qty,
      })
      ticketItems.push({ portionId, portionName: pt.name || 'Ticket', qty })
    }
  }

  if (lineItems.length === 0) {
    throw new functions.https.HttpsError('invalid-argument', 'No valid items in cart.')
  }

  const metadata = { eventId, directorId, type: 'store_checkout' }
  if (context.auth?.uid) metadata.userId = context.auth.uid
  if (ticketItems.length > 0) {
    metadata.tickets = JSON.stringify(ticketItems)
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      payment_method_options: { card: { request_three_d_secure: 'any' } },
      line_items: lineItems,
      success_url: successUrl,
      cancel_url: cancelUrl,
      customer_email: email,
      metadata,
      payment_intent_data: {
        statement_descriptor: 'CROWN HUB',
        receipt_email: email,
        transfer_data: { destination: connectAccountId },
      },
    })
    return { url: session.url }
  } catch (err) {
    console.error('createStoreCheckout error:', err)
    throw new functions.https.HttpsError('internal', err.message || 'Could not create checkout.')
  }
})

// Marketplace fee config: 10% default, 8% at $10k+, 6% at $50k+ (tiered)
const MARKETPLACE_FEE_TIERS = [
  { minSalesCents: 5000000, rate: 0.06 },
  { minSalesCents: 1000000, rate: 0.08 },
  { minSalesCents: 0, rate: 0.10 },
]
const STRIPE_RATE = 0.029
const STRIPE_FIXED_CENTS = 30

function getSellerFeeRate(lifetimeSalesCents) {
  const total = parseInt(lifetimeSalesCents, 10) || 0
  for (const tier of MARKETPLACE_FEE_TIERS) {
    if (total >= tier.minSalesCents) return tier.rate
  }
  return 0.10
}

/**
 * Create Stripe Checkout for marketplace cart (user store items).
 * Fee: 10% on item+shipping (tiered for high-volume sellers). Processing ~2.9% baked into charge.
 * data: { items: [{ sellerId, sellerUsername, itemId, name, priceCents, shippingCents?, photoUrl }], customerEmail, origin }
 */
exports.createMarketplaceCheckout = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  if (!stripe) {
    throw new functions.https.HttpsError('failed-precondition', 'Marketplace checkout is not configured.')
  }
  const { items, customerEmail, origin } = data || {}
  if (!Array.isArray(items) || items.length === 0) {
    throw new functions.https.HttpsError('invalid-argument', 'Cart items required.')
  }
  const email = (customerEmail || '').trim()
  if (!email || !email.includes('@')) {
    throw new functions.https.HttpsError('invalid-argument', 'Valid customer email required.')
  }

  const db = admin.firestore()
  const buyerId = context.auth.uid

  // Build base per seller (item + shipping), get tiered fee rate, compute net payout
  const sellerIds = [...new Set(items.map((i) => i.sellerId).filter(Boolean))]
  const sellerBaseCents = {}
  const sellerNetCents = {}
  const sellerFeeRate = {}

  for (const sid of sellerIds) {
    const userSnap = await db.collection('users').doc(sid).get()
    const userData = userSnap.exists ? userSnap.data() : {}
    const connectId = userData.stripeConnectAccountId
    if (!connectId) {
      const username = userData.username || 'Unknown'
      throw new functions.https.HttpsError(
        'failed-precondition',
        `Seller @${username} has not connected Stripe to receive payments. They must complete Connect setup in Manage My Store.`
      )
    }
    const lifetimeSales = parseInt(userData.marketPlaceLifetimeSalesCents, 10) || 0
    sellerFeeRate[sid] = getSellerFeeRate(lifetimeSales)
    sellerBaseCents[sid] = 0
  }

  for (const it of items) {
    const priceCents = parseInt(it.priceCents, 10) || 0
    const shippingCents = parseInt(it.shippingCents, 10) || 0
    const qty = Math.max(1, parseInt(it.quantity, 10) || 1)
    const baseCents = (priceCents + shippingCents) * qty
    if (baseCents < 1 || !it.sellerId) continue
    sellerBaseCents[it.sellerId] = (sellerBaseCents[it.sellerId] || 0) + baseCents
    // Validate inventory: ensure item exists and has sufficient quantity
    const storeSnap = await db.collection('users').doc(it.sellerId).collection('storeItems').doc(it.itemId).get()
    if (!storeSnap.exists) {
      throw new functions.https.HttpsError('failed-precondition', `Item "${it.name || 'Unknown'}" is no longer available.`)
    }
    const available = Math.max(0, parseInt(storeSnap.data().quantity, 10) || 1)
    if (qty > available) {
      throw new functions.https.HttpsError('failed-precondition', `Only ${available} of "${it.name || 'Unknown'}" available. Please update your cart.`)
    }
  }
  const cartItems = items.map((i) => ({
    sellerId: i.sellerId,
    itemId: i.itemId,
    quantity: Math.max(1, parseInt(i.quantity, 10) || 1),
  }))

  let totalBaseCents = 0
  for (const sid of sellerIds) {
    const base = sellerBaseCents[sid] || 0
    totalBaseCents += base
    const rate = sellerFeeRate[sid] || 0.10
    sellerNetCents[sid] = Math.round(base * (1 - rate))
  }

  if (totalBaseCents < 1) {
    throw new functions.https.HttpsError('invalid-argument', 'No valid items in cart.')
  }

  // Bake in Stripe 2.9% + $0.30: charge enough so after Stripe's cut we have totalBaseCents
  const chargeCents = Math.ceil((totalBaseCents + STRIPE_FIXED_CENTS) / (1 - STRIPE_RATE))

  const base = origin || 'https://crown-hub-586a9.web.app'
  const successUrl = `${base}/user/marketplace/checkout?checkout=success&session_id={CHECKOUT_SESSION_ID}`
  const cancelUrl = `${base}/user/marketplace/cart`

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      payment_method_options: { card: { request_three_d_secure: 'any' } },
      line_items: [{
        price_data: {
          currency: 'usd',
          unit_amount: chargeCents,
          product_data: {
            name: 'Marketplace purchase',
            description: items.length === 1
              ? (items[0].name || 'Item').substring(0, 500)
              : `${items.length} items from marketplace`,
            images: items[0]?.photoUrl ? [items[0].photoUrl] : undefined,
          },
        },
        quantity: 1,
      }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      customer_email: email,
      metadata: {
        type: 'marketplace_checkout',
        buyerId,
        breakdown: JSON.stringify(sellerNetCents),
        baseBySeller: JSON.stringify(sellerBaseCents),
        cartItems: JSON.stringify(cartItems),
      },
      payment_intent_data: {
        statement_descriptor: 'CROWN HUB',
        receipt_email: email,
      },
    })
    return { url: session.url }
  } catch (err) {
    console.error('createMarketplaceCheckout error:', err)
    throw new functions.https.HttpsError('internal', err.message || 'Could not create checkout.')
  }
})

/**
 * Create Stripe Checkout for vote credits purchase.
 * data: { items: [{ productId, name, credits, priceCents, quantity }], customerEmail, origin, returnTo? }
 */
exports.createVoteCreditsCheckout = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  if (!stripe) {
    throw new functions.https.HttpsError('failed-precondition', 'Stripe not configured.')
  }
  const { items, customerEmail, returnTo } = data || {}
  if (!Array.isArray(items) || items.length === 0) {
    throw new functions.https.HttpsError('invalid-argument', 'Cart items required.')
  }
  const email = (customerEmail || '').trim()
  if (!email || !email.includes('@')) {
    throw new functions.https.HttpsError('invalid-argument', 'Valid customer email required.')
  }

  const userId = context.auth.uid
  let totalCredits = 0
  let totalCents = 0
  for (const it of items) {
    const credits = parseInt(it.credits, 10) || 0
    const priceCents = parseInt(it.priceCents, 10) || 0
    const qty = parseInt(it.quantity, 10) || 1
    totalCredits += credits * qty
    totalCents += priceCents * qty
  }
  if (totalCredits < 1 || totalCents < 1) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid cart.')
  }

  // Always use production base for Stripe redirects so user returns to Vote Credits page
  // (avoids mobile/capacitor/wrong-origin redirecting to home instead of vote-credits)
  const base = 'https://crown-hub-586a9.web.app'
  const successUrl = returnTo
    ? `${base}/user/vote-credits?checkout=success&session_id={CHECKOUT_SESSION_ID}&returnTo=${returnTo}`
    : `${base}/user/vote-credits?checkout=success&session_id={CHECKOUT_SESSION_ID}`
  const cancelUrl = `${base}/user/vote-credits${returnTo ? `?returnTo=${returnTo}` : ''}`

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      payment_method_options: { card: { request_three_d_secure: 'any' } },
      line_items: [{
        price_data: {
          currency: 'usd',
          unit_amount: totalCents,
          product_data: {
            name: 'Vote Credits',
            description: `${totalCredits} voting credits for Crown Hub`,
            images: items[0]?.imageUrl ? [items[0].imageUrl] : undefined,
          },
        },
        quantity: 1,
      }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      customer_email: email,
      metadata: {
        type: 'vote_credits',
        userId,
        totalCredits: String(totalCredits),
        returnTo: returnTo || '',
      },
      payment_intent_data: {
        statement_descriptor: 'CROWN HUB',
        receipt_email: email,
      },
    })
    return { url: session.url }
  } catch (err) {
    console.error('createVoteCreditsCheckout error:', err)
    throw new functions.https.HttpsError('internal', err.message || 'Could not create checkout.')
  }
})

/**
 * Validate event vote credit promo code. Returns discount info for display.
 * data: { eventId, code, cartTotalCents }
 */
exports.validateEventPromoCode = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, code, cartTotalCents } = data || {}
  const codeTrim = (code || '').trim().toLowerCase()
  if (!eventId || !codeTrim || !cartTotalCents || cartTotalCents < 1) {
    return { valid: false, error: 'Invalid parameters.' }
  }
  const db = admin.firestore()
  const promoSnap = await db.collection('events').doc(eventId).collection('promoCodes')
    .where('code', '==', codeTrim)
    .limit(1)
    .get()
  if (promoSnap.empty) {
    return { valid: false, error: 'Invalid or expired code.' }
  }
  const d = promoSnap.docs[0].data()
  const used = d.usedCount || 0
  const max = d.maxUses || 0
  if (max > 0 && used >= max) {
    return { valid: false, error: 'This code has reached its use limit.' }
  }
  const pct = d.discountPercent || 0
  const fixed = d.discountCents || 0
  let discountCents = 0
  if (pct > 0) discountCents = Math.round(cartTotalCents * (Math.min(100, pct) / 100))
  else if (fixed > 0) discountCents = Math.min(fixed, cartTotalCents)
  if (discountCents <= 0) {
    return { valid: false, error: 'Code applies no discount to this cart.' }
  }
  return { valid: true, discountCents }
})

/**
 * Create Stripe Checkout for per-event vote credits. Payment split: 90% to director, 10% platform.
 * data: { eventId, items: [...], customerEmail, origin, promoCode? }
 */
exports.createEventVoteCreditsCheckout = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  if (!stripe) {
    throw new functions.https.HttpsError('failed-precondition', 'Stripe not configured.')
  }
  const { eventId, items, customerEmail, promoCode } = data || {}
  if (!eventId || !Array.isArray(items) || items.length === 0) {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and cart items required.')
  }
  const email = (customerEmail || '').trim()
  if (!email || !email.includes('@')) {
    throw new functions.https.HttpsError('invalid-argument', 'Valid customer email required.')
  }

  const db = admin.firestore()
  const eventSnap = await db.collection('events').doc(eventId).get()
  if (!eventSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Event not found.')
  }
  const event = eventSnap.data()
  if (!event.votingEnabled) {
    throw new functions.https.HttpsError('failed-precondition', 'Voting is not enabled for this event.')
  }
  const directorId = event.directorId
  if (!directorId) {
    throw new functions.https.HttpsError('failed-precondition', 'Event has no director.')
  }
  const directorSnap = await db.collection('users').doc(directorId).get()
  const connectAccountId = directorSnap.exists ? directorSnap.data().stripeConnectAccountId : null
  if (!connectAccountId) {
    throw new functions.https.HttpsError('failed-precondition', 'Director has not connected Stripe to receive vote credit payments.')
  }

  const userId = context.auth.uid
  let totalCredits = 0
  let totalCents = 0
  for (const it of items) {
    const credits = parseInt(it.credits, 10) || 0
    const priceCents = parseInt(it.priceCents, 10) || 0
    const qty = parseInt(it.quantity, 10) || 1
    totalCredits += credits * qty
    totalCents += priceCents * qty
  }
  if (totalCredits < 1 || totalCents < 1) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid cart.')
  }

  let discountCents = 0
  let promoDocId = null
  const codeTrim = (promoCode || '').trim().toLowerCase()
  if (codeTrim) {
    const promoSnap = await db.collection('events').doc(eventId).collection('promoCodes')
      .where('code', '==', codeTrim)
      .limit(1)
      .get()
    if (!promoSnap.empty) {
      const promo = promoSnap.docs[0]
      const d = promo.data()
      const used = (d.usedCount || 0)
      const max = (d.maxUses || 0)
      if (max <= 0 || used < max) {
        const pct = (d.discountPercent || 0)
        const fixed = (d.discountCents || 0)
        if (pct > 0) {
          discountCents = Math.round(totalCents * (Math.min(100, pct) / 100))
        } else if (fixed > 0) {
          discountCents = Math.min(fixed, totalCents)
        }
        if (discountCents > 0) promoDocId = promo.id
      }
    }
  }
  const finalCents = Math.max(0, totalCents - discountCents)
  const platformFeeCents = Math.round(finalCents * 0.10)
  const base = 'https://crown-hub-586a9.web.app'
  const successUrl = `${base}/user/event/${eventId}/buy-credits?checkout=success&session_id={CHECKOUT_SESSION_ID}`
  const cancelUrl = `${base}/user/event/${eventId}/buy-credits`

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      payment_method_options: { card: { request_three_d_secure: 'any' } },
      line_items: [{
        price_data: {
          currency: 'usd',
          unit_amount: finalCents,
          product_data: {
            name: `Vote Credits for ${event.name || 'Event'}`,
            description: `${totalCredits} voting credits for this event${discountCents > 0 ? ` ($${(discountCents / 100).toFixed(2)} off)` : ''}`,
          },
        },
        quantity: 1,
      }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      customer_email: email,
      metadata: {
        type: 'event_vote_credits',
        userId,
        eventId,
        totalCredits: String(totalCredits),
        promoDocId: promoDocId || '',
      },
      payment_intent_data: {
        statement_descriptor: 'CROWN HUB',
        receipt_email: email,
        application_fee_amount: platformFeeCents,
        transfer_data: { destination: connectAccountId },
      },
    })
    return { url: session.url }
  } catch (err) {
    console.error('createEventVoteCreditsCheckout error:', err)
    throw new functions.https.HttpsError('internal', err.message || 'Could not create checkout.')
  }
})

/**
 * Complete event vote credits checkout. Adds credits to users/{userId}/eventCredits/{eventId}.
 */
exports.completeEventVoteCreditsCheckout = functions.https.onCall(async (data, _context) => {
  const { sessionId } = data || {}
  if (!sessionId) {
    throw new functions.https.HttpsError('invalid-argument', 'sessionId required.')
  }
  if (!stripe) {
    throw new functions.https.HttpsError('failed-precondition', 'Stripe not configured.')
  }
  const db = admin.firestore()

  const session = await stripe.checkout.sessions.retrieve(sessionId)
  if (session.payment_status !== 'paid') {
    throw new functions.https.HttpsError('failed-precondition', 'Payment not completed.')
  }
  const meta = session.metadata || {}
  if (meta.type !== 'event_vote_credits' || !meta.userId || !meta.eventId) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid session type.')
  }
  const creditsToAdd = parseInt(meta.totalCredits, 10) || 0
  if (creditsToAdd < 1) {
    throw new functions.https.HttpsError('invalid-argument', 'No credits in session.')
  }

  const paymentDoc = db.collection('eventVoteCreditPayments').doc(sessionId)
  const existing = await paymentDoc.get()
  if (existing.exists) {
    return { success: true, alreadyProcessed: true }
  }

  const creditRef = db.collection('users').doc(meta.userId).collection('eventCredits').doc(meta.eventId)
  const promoDocId = (meta.promoDocId || '').trim()
  const promoRef = promoDocId ? db.collection('events').doc(meta.eventId).collection('promoCodes').doc(promoDocId) : null
  const amountCents = session.amount_total ?? 0
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(paymentDoc)
    if (snap.exists) return
    tx.set(paymentDoc, { userId: meta.userId, eventId: meta.eventId, credits: creditsToAdd, amountCents, processedAt: FieldValue.serverTimestamp() })
    const creditSnap = await tx.get(creditRef)
    if (creditSnap.exists) {
      tx.update(creditRef, { credits: (creditSnap.data().credits || 0) + creditsToAdd, eventId: meta.eventId, updatedAt: FieldValue.serverTimestamp() })
    } else {
      tx.set(creditRef, { credits: creditsToAdd, eventId: meta.eventId, updatedAt: FieldValue.serverTimestamp() })
    }
    if (promoRef) {
      const promoSnap = await tx.get(promoRef)
      if (promoSnap.exists) {
        tx.update(promoRef, { usedCount: (promoSnap.data().usedCount || 0) + 1 })
      }
    }
  })
  console.log('completeEventVoteCreditsCheckout: Added', creditsToAdd, 'credits to user', meta.userId, 'for event', meta.eventId)
  return { success: true }
})

/**
 * Complete vote credits checkout after payment. Call when redirect has session_id.
 * Backup for when webhook does not run or runs after user lands on success page.
 */
exports.completeVoteCreditsCheckout = functions.https.onCall(async (data, _context) => {
  const { sessionId } = data || {}
  if (!sessionId) {
    throw new functions.https.HttpsError('invalid-argument', 'sessionId required.')
  }
  if (!stripe) {
    throw new functions.https.HttpsError('failed-precondition', 'Stripe not configured.')
  }
  const db = admin.firestore()

  const session = await stripe.checkout.sessions.retrieve(sessionId)
  if (session.payment_status !== 'paid') {
    throw new functions.https.HttpsError('failed-precondition', 'Payment not completed.')
  }
  const meta = session.metadata || {}
  if (meta.type !== 'vote_credits' || !meta.userId) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid session type.')
  }
  const creditsToAdd = parseInt(meta.totalCredits || meta.creditsToAdd, 10) || 0
  if (creditsToAdd < 1) {
    throw new functions.https.HttpsError('invalid-argument', 'No credits in session.')
  }

  const paymentDoc = db.collection('voteCreditPayments').doc(sessionId)
  const existing = await paymentDoc.get()
  if (existing.exists) {
    return { success: true, alreadyProcessed: true }
  }

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(paymentDoc)
    if (snap.exists) return
    tx.set(paymentDoc, { userId: meta.userId, credits: creditsToAdd, processedAt: FieldValue.serverTimestamp() })
    tx.update(db.collection('users').doc(meta.userId), { voteCredits: FieldValue.increment(creditsToAdd) })
  })
  console.log('completeVoteCreditsCheckout: Added', creditsToAdd, 'credits to user', meta.userId)
  return { success: true }
})

/**
 * Reconcile vote credits: find recent paid vote_credits checkout sessions for this user
 * that haven't been processed, and add credits. Use when credits didn't appear after purchase.
 */
exports.reconcileVoteCredits = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  if (!stripe) {
    throw new functions.https.HttpsError('failed-precondition', 'Stripe not configured.')
  }
  const userId = context.auth.uid
  const db = admin.firestore()

  let totalAdded = 0
  const sevenDaysAgo = Math.floor(Date.now() / 1000) - 7 * 24 * 60 * 60
  let sessions
  try {
    sessions = await stripe.checkout.sessions.list({ limit: 50, created: { gte: sevenDaysAgo } })
  } catch (err) {
    console.error('reconcileVoteCredits list error:', err)
    throw new functions.https.HttpsError('internal', 'Could not look up purchases.')
  }

  for (const session of sessions.data || []) {
    if (session.payment_status !== 'paid') continue
    const meta = session.metadata || {}
    if (meta.type !== 'vote_credits' || meta.userId !== userId) continue

    const creditsToAdd = parseInt(meta.totalCredits || meta.creditsToAdd, 10) || 0
    if (creditsToAdd < 1) continue

    const paymentDoc = db.collection('voteCreditPayments').doc(session.id)
    const existing = await paymentDoc.get()
    if (existing.exists) continue

    try {
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(paymentDoc)
        if (snap.exists) return
        tx.set(paymentDoc, { userId, credits: creditsToAdd, processedAt: FieldValue.serverTimestamp() })
        tx.update(db.collection('users').doc(userId), { voteCredits: FieldValue.increment(creditsToAdd) })
      })
      totalAdded += creditsToAdd
      console.log('reconcileVoteCredits: Added', creditsToAdd, 'credits for session', session.id)
    } catch (err) {
      console.error('reconcileVoteCredits process error:', session.id, err)
    }
  }

  return { creditsAdded: totalAdded, message: totalAdded > 0 ? `Added ${totalAdded} credits.` : 'No unprocessed purchases found.' }
})

/**
 * Complete store checkout after payment. Call when redirect has session_id.
 * Backup for when webhook does not run (e.g. webhook not configured).
 */
exports.completeStoreCheckout = functions.https.onCall(async (data, _context) => {
  const { sessionId } = data || {}
  if (!sessionId) {
    throw new functions.https.HttpsError('invalid-argument', 'sessionId required.')
  }
  if (!stripe) {
    throw new functions.https.HttpsError('failed-precondition', 'Stripe not configured.')
  }
  const db = admin.firestore()

  const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['line_items.data.price.product'] })
  if (session.payment_status !== 'paid') {
    throw new functions.https.HttpsError('failed-precondition', 'Payment not completed.')
  }
  const meta = session.metadata || {}
  if (meta.type !== 'store_checkout' || !meta.eventId) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid session type.')
  }
  const eventId = meta.eventId
  const eventRef = db.collection('events').doc(eventId)

  const ordersWithSession = await eventRef.collection('orders').where('stripeSessionId', '==', sessionId).limit(1).get()
  if (!ordersWithSession.empty) {
    return { success: true, alreadyProcessed: true }
  }

  const lineItems = session.line_items?.data || []
  const items = lineItems.map((li) => ({
    name: li?.description || li?.price?.product?.name || 'Item',
    quantity: li?.quantity || 1,
    unit_amount: li?.price?.unit_amount || li?.amount_total || 0,
  }))

  const orderData = {
    type: 'store',
    stripeSessionId: sessionId,
    customerEmail: session.customer_email || session.customer_details?.email || '',
    amountTotal: session.amount_total || 0,
    items,
    createdAt: FieldValue.serverTimestamp(),
    source: 'completeStoreCheckout',
  }
  if (meta.userId) orderData.userId = meta.userId
  const orderRef = await eventRef.collection('orders').add(orderData)
  console.log('Saved store order (backup) for event', eventId)

  const customerEmail = session.customer_email || session.customer_details?.email || ''
  if (!meta.tickets) {
    console.log('completeStoreCheckout: No ticket metadata. Purchase may not have included tickets.')
  }
  if (meta.tickets && customerEmail) {
    try {
      const ticketItems = JSON.parse(meta.tickets)
      const eventSnap = await eventRef.get()
      const eventName = eventSnap.exists ? eventSnap.data().name : ''
      const tickets = []
      for (const { portionId, portionName, qty } of ticketItems) {
        for (let i = 0; i < (qty || 1); i++) {
          const ticketRef = await eventRef.collection('tickets').add({
            portionId,
            orderId: orderRef.id,
            customerEmail,
            status: 'valid',
            createdAt: FieldValue.serverTimestamp(),
          })
          tickets.push({ ticketId: ticketRef.id, portionName })
        }
      }
      if (tickets.length > 0) {
        await sendTicketEmail(eventName, customerEmail, tickets, eventId)
        console.log('Created', tickets.length, 'tickets (backup) for event', eventId)
      }
    } catch (ticketErr) {
      console.error('Ticket creation (backup) failed:', ticketErr)
    }
  }

  return { success: true }
})

/**
 * Resend ticket email for an order. Callable by event director only.
 * data: { eventId, orderId }
 */
exports.resendTicketEmail = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, orderId } = data || {}
  if (!eventId || !orderId) {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and orderId required.')
  }
  const db = admin.firestore()
  const eventSnap = await db.collection('events').doc(eventId).get()
  if (!eventSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Event not found.')
  }
  if (eventSnap.data().directorId !== context.auth.uid) {
    throw new functions.https.HttpsError('permission-denied', 'Only the event director can resend ticket emails.')
  }
  const orderSnap = await db.collection('events').doc(eventId).collection('orders').doc(orderId).get()
  if (!orderSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Order not found.')
  }
  const order = orderSnap.data()
  const customerEmail = order.customerEmail || ''
  if (!customerEmail || !customerEmail.includes('@')) {
    throw new functions.https.HttpsError('invalid-argument', 'Order has no valid customer email.')
  }
  const ticketsSnap = await db.collection('events').doc(eventId).collection('tickets')
    .where('orderId', '==', orderId)
    .get()
  if (ticketsSnap.empty) {
    throw new functions.https.HttpsError('failed-precondition', 'No tickets found for this order. Ticket emails are only sent for ticket purchases.')
  }
  const portionIds = [...new Set(ticketsSnap.docs.map((d) => d.data().portionId).filter(Boolean))]
  const portionMap = {}
  for (const pid of portionIds) {
    const pSnap = await db.collection('events').doc(eventId).collection('ticketedPortions').doc(pid).get()
    if (pSnap.exists) portionMap[pid] = pSnap.data().name || 'Ticket'
  }
  const tickets = ticketsSnap.docs.map((d) => {
    const data = d.data()
    const portionName = (data.portionId && portionMap[data.portionId]) || 'Event ticket'
    return { ticketId: d.id, portionName }
  })
  if (!resend) {
    throw new functions.https.HttpsError('failed-precondition', 'Resend is not configured. Set resend.api_key and resend.from. See EMAIL_SETUP.md.')
  }
  const eventName = eventSnap.data().name || ''
  await sendTicketEmail(eventName, customerEmail, tickets, eventId)
  return { sent: true, count: tickets.length }
})

/**
 * Validate a ticket (scanner). Marks as scanned on success. Callable by event director only.
 * data: { eventId, ticketId }
 */
exports.validateTicket = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, ticketId } = data || {}
  if (!eventId || !ticketId) {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and ticketId required.')
  }
  const db = admin.firestore()
  const eventSnap = await db.collection('events').doc(eventId).get()
  if (!eventSnap.exists) {
    return { valid: false, message: 'Event not found.' }
  }
  if (eventSnap.data().directorId !== context.auth.uid) {
    throw new functions.https.HttpsError('permission-denied', 'Only the event director can validate tickets.')
  }
  const ticketRef = db.collection('events').doc(eventId).collection('tickets').doc(ticketId)
  try {
    const result = await db.runTransaction(async (tx) => {
      const ticketSnap = await tx.get(ticketRef)
      if (!ticketSnap.exists) {
        return { valid: false, message: 'Invalid ticket.' }
      }
      const ticket = ticketSnap.data()
      if (ticket.status === 'scanned') {
        return { valid: false, message: 'Already used.', portionName: 'Ticket' }
      }
      let portionName = 'Ticket'
      if (ticket.portionId) {
        const portionSnap = await tx.get(db.collection('events').doc(eventId).collection('ticketedPortions').doc(ticket.portionId))
        if (portionSnap.exists) {
          portionName = portionSnap.data().name || portionName
        }
      }
      tx.update(ticketRef, {
        status: 'scanned',
        scannedAt: FieldValue.serverTimestamp(),
        scannedBy: context.auth.uid,
      })
      return { valid: true, message: 'Ticket validated.', portionName }
    })
    return result
  } catch (err) {
    console.error('validateTicket error:', err)
    return { valid: false, message: err.message || 'Validation failed.' }
  }
})

/**
 * Add manual contestant with registration. Director only. Creates contestant, registration doc, sends email with QR.
 * data: { eventId, name, email, phone, number, photoUrl, optionalAreaIds[] }
 */
exports.addManualContestantWithRegistration = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, name, email, phone, number, photoUrl, optionalAreaIds } = data || {}
  if (!eventId || !name?.trim()) {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and name required.')
  }
  const db = admin.firestore()
  const eventSnap = await db.collection('events').doc(eventId).get()
  if (!eventSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Event not found.')
  }
  const eventData = eventSnap.data()
  if (eventData.directorId !== context.auth.uid) {
    throw new functions.https.HttpsError('permission-denied', 'Only the event director can add contestants.')
  }
  if (!eventData.registrationEnabled) {
    throw new functions.https.HttpsError('failed-precondition', 'Registration is not enabled for this event.')
  }
  const emailTrim = (email || '').trim()
  if (!emailTrim || !emailTrim.includes('@')) {
    throw new functions.https.HttpsError('invalid-argument', 'Email is required to send the QR code.')
  }

  const areasSnap = await db.collection('events').doc(eventId).collection('areas').get()
  const areas = areasSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
  const mandatoryAreas = areas.filter((a) => a.mandatory !== false)
  const mandatoryPrices = eventData.registrationMandatoryPrices || {}
  const optionals = eventData.registrationOptionals || []
  const selectedOptionalIds = Array.isArray(optionalAreaIds) ? optionalAreaIds : []

  const lineItems = []
  let invoiceCents = 0
  for (const area of mandatoryAreas) {
    const priceCents = parseInt(mandatoryPrices[area.id], 10) || 0
    lineItems.push({ name: area.name || 'Mandatory', priceCents })
    invoiceCents += priceCents
  }
  for (const optId of selectedOptionalIds) {
    const opt = optionals.find((o) => o.areaId === optId)
    if (opt) {
      lineItems.push({ name: opt.name || 'Optional', priceCents: opt.priceCents || 0 })
      invoiceCents += (opt.priceCents || 0)
    }
  }

  const contestantsSnap = await db.collection('events').doc(eventId).collection('contestants').get()
  const maxOrder = Math.max(-1, ...contestantsSnap.docs.map((d) => d.data().order ?? 999))
  const mandatoryAreaIds = mandatoryAreas.map((a) => a.id)
  const contestantAreaIds = [...mandatoryAreaIds, ...selectedOptionalIds]

  const batch = db.batch()
  const contestantRef = db.collection('events').doc(eventId).collection('contestants').doc()
  const registrationRef = db.collection('events').doc(eventId).collection('registrations').doc()
  const registrationId = registrationRef.id

  batch.set(contestantRef, {
    name: (name || '').trim(),
    number: (number || '').trim() || null,
    photoUrl: (photoUrl || '').trim() || null,
    email: emailTrim,
    phone: (phone || '').trim() || null,
    areaIds: contestantAreaIds,
    order: maxOrder + 1,
    registrationId,
    signUpEmail: emailTrim,
  })

  batch.set(registrationRef, {
    contestantId: contestantRef.id,
    registrationId,
    email: emailTrim,
    phone: (phone || '').trim() || null,
    name: (name || '').trim(),
    mandatoryAreaIds,
    optionalAreaIds: selectedOptionalIds,
    invoiceCents,
    lineItems,
    paymentStatus: 'pending',
    checkInStatus: 'open',
    source: 'manual_add',
    linkedUserId: null,
    createdAt: FieldValue.serverTimestamp(),
  })

  await batch.commit()

  await sendRegistrationEmail(
    emailTrim,
    eventData.name || 'the event',
    (name || '').trim(),
    registrationId,
    lineItems,
    invoiceCents,
    { eventId, contestantId: contestantRef.id }
  )

  return { contestantId: contestantRef.id, registrationId }
})

/**
 * Link contestant to authenticated user (Contestant Portal). Verifies email match.
 * data: { eventId, contestantId }
 */
exports.linkContestantToPortal = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, contestantId } = data || {}
  if (!eventId || !contestantId) {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and contestantId required.')
  }
  const userEmail = (context.auth.token.email || '').trim().toLowerCase()
  if (!userEmail || !userEmail.includes('@')) {
    throw new functions.https.HttpsError('failed-precondition', 'Your account must have an email to link a contestant profile.')
  }
  const db = admin.firestore()
  const contestantSnap = await db.collection('events').doc(eventId).collection('contestants').doc(contestantId).get()
  if (!contestantSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Contestant not found.')
  }
  const c = contestantSnap.data()
  const contestantEmail = ((c.email || c.signUpEmail || '').trim() || '').toLowerCase()
  if (!contestantEmail || contestantEmail !== userEmail) {
    throw new functions.https.HttpsError('permission-denied', 'Your email does not match this contestant. Sign in with the email used for registration.')
  }
  if (c.userId === context.auth.uid) {
    return { success: true, alreadyLinked: true }
  }
  if (c.userId && c.userId !== context.auth.uid) {
    throw new functions.https.HttpsError('failed-precondition', 'This contestant profile is already linked to another account.')
  }
  await db.collection('events').doc(eventId).collection('contestants').doc(contestantId).update({
    userId: context.auth.uid,
  })
  // Also link registration if it exists
  if (c.registrationId) {
    await db.collection('events').doc(eventId).collection('registrations').doc(c.registrationId).update({
      linkedUserId: context.auth.uid,
    })
  }
  return { success: true }
})

/**
 * Validate registration (scanner). Returns registration + contestant + invoice for check-in. Director only.
 * data: { eventId, registrationId }
 */
exports.validateRegistration = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, registrationId } = data || {}
  if (!eventId || !registrationId) {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and registrationId required.')
  }
  const db = admin.firestore()
  const eventSnap = await db.collection('events').doc(eventId).get()
  if (!eventSnap.exists) {
    return { valid: false, message: 'Event not found.' }
  }
  if (eventSnap.data().directorId !== context.auth.uid) {
    throw new functions.https.HttpsError('permission-denied', 'Only the event director can validate registrations.')
  }
  const regSnap = await db.collection('events').doc(eventId).collection('registrations').doc(registrationId).get()
  if (!regSnap.exists) {
    return { valid: false, message: 'Invalid registration.' }
  }
  const reg = regSnap.data()
  const contestantSnap = await db.collection('events').doc(eventId).collection('contestants').doc(reg.contestantId).get()
  if (!contestantSnap.exists) {
    return { valid: false, message: 'Contestant not found.' }
  }
  const contestant = contestantSnap.data()
  return {
    valid: true,
    registration: { ...reg, id: regSnap.id },
    contestant: { ...contestant, id: contestantSnap.id },
    message: reg.checkInStatus === 'closed' ? 'Registration already closed.' : 'Valid',
  }
})

/**
 * Close registration at check-in. Director only. Sets payment method and checkInStatus.
 * data: { eventId, registrationId, paymentMethod }
 */
exports.closeRegistration = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const { eventId, registrationId, paymentMethod } = data || {}
  if (!eventId || !registrationId) {
    throw new functions.https.HttpsError('invalid-argument', 'eventId and registrationId required.')
  }
  const db = admin.firestore()
  const eventSnap = await db.collection('events').doc(eventId).get()
  if (!eventSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Event not found.')
  }
  if (eventSnap.data().directorId !== context.auth.uid) {
    throw new functions.https.HttpsError('permission-denied', 'Only the event director can close registrations.')
  }
  const validMethods = ['prepaid', 'cash', 'other']
  const method = validMethods.includes(paymentMethod) ? paymentMethod : 'other'

  const regRef = db.collection('events').doc(eventId).collection('registrations').doc(registrationId)
  const regSnap = await regRef.get()
  if (!regSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Registration not found.')
  }
  const reg = regSnap.data()
  if (reg.checkInStatus === 'closed') {
    return { success: true, alreadyClosed: true, registration: { ...reg, id: regSnap.id } }
  }

  await regRef.update({
    checkInStatus: 'closed',
    paymentStatus: method,
    closedAt: FieldValue.serverTimestamp(),
    closedBy: context.auth.uid,
  })

  const updated = (await regRef.get()).data()
  const contestantSnap = await db.collection('events').doc(eventId).collection('contestants').doc(reg.contestantId).get()
  const contestant = contestantSnap.exists ? { ...contestantSnap.data(), id: contestantSnap.id } : null

  return {
    success: true,
    registration: { ...updated, id: regSnap.id },
    contestant,
    eventName: eventSnap.data().name || '',
  }
})

/**
 * Create Stripe Checkout for contestant sign-up (single payment, destination charge).
 * data: { eventId, name, email, divisionId, photoUrl, areaIds[], origin }
 */
exports.createContestantSignupCheckout = functions.https.onCall(async (data, context) => {
  if (!stripe) {
    throw new functions.https.HttpsError('failed-precondition', 'Sign-up checkout is not configured.')
  }
  const { eventId, name, email, divisionId, photoUrl, areaIds, origin } = data || {}
  if (!eventId || !name?.trim() || !email?.trim()) {
    throw new functions.https.HttpsError('invalid-argument', 'eventId, name, and email required.')
  }
  const db = admin.firestore()
  const eventSnap = await db.collection('events').doc(eventId).get()
  if (!eventSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Event not found.')
  }
  const eventData = eventSnap.data()
  if (!eventData.publicStoreEnabled || !eventData.signUpEnabled) {
    throw new functions.https.HttpsError('failed-precondition', 'Contestant sign-up is not enabled.')
  }
  const directorId = eventData.directorId
  if (!directorId) {
    throw new functions.https.HttpsError('failed-precondition', 'Event has no director.')
  }
  const userSnap = await db.collection('users').doc(directorId).get()
  const connectAccountId = userSnap.exists ? userSnap.data().stripeConnectAccountId : null
  if (!connectAccountId) {
    throw new functions.https.HttpsError('failed-precondition', 'Director has not connected Stripe.')
  }

  const registrationEnabled = !!eventData.registrationEnabled
  let feeCents = parseInt(eventData.signUpFeeCents, 10) || 0
  if (registrationEnabled) {
    const areasSnap = await db.collection('events').doc(eventId).collection('areas').get()
    const areas = areasSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
    const mandatoryAreas = areas.filter((a) => a.mandatory !== false)
    const mandatoryPrices = eventData.registrationMandatoryPrices || {}
    let mandatoryTotal = 0
    for (const area of mandatoryAreas) {
      mandatoryTotal += parseInt(mandatoryPrices[area.id], 10) || 0
    }
    const optionals = eventData.registrationOptionals || []
    const selectedIds = Array.isArray(areaIds) ? areaIds : []
    let optionalTotal = 0
    for (const id of selectedIds) {
      const opt = optionals.find((o) => o.areaId === id)
      if (opt) optionalTotal += (opt.priceCents || 0)
    }
    feeCents = mandatoryTotal + optionalTotal
  }
  const base = origin || 'https://crown-hub-586a9.web.app'
  const successUrl = `${base}/e/${eventId}?signup=success&session_id={CHECKOUT_SESSION_ID}`
  const cancelUrl = `${base}/e/${eventId}?signup=cancelled`

  if (feeCents > 0) {
    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        payment_method_types: ['card'],
        payment_method_options: { card: { request_three_d_secure: 'any' } },
        line_items: [{
          price_data: {
            currency: 'usd',
            unit_amount: feeCents,
            product_data: {
              name: `Contestant sign-up: ${(name || '').trim().substring(0, 200)}`,
              description: `Entry fee for ${eventData.name || 'event'}`,
            },
          },
          quantity: 1,
        }],
        success_url: successUrl,
        cancel_url: cancelUrl,
        customer_email: email.trim(),
        metadata: {
          type: 'contestant_signup',
          eventId,
          directorId,
          name: (name || '').trim().substring(0, 500),
          email: (email || '').trim().substring(0, 500),
          divisionId: (divisionId || '').substring(0, 128),
          photoUrl: (photoUrl || '').substring(0, 500) || '',
          areaIds: Array.isArray(areaIds) ? JSON.stringify(areaIds) : '[]',
          ...(context.auth?.uid && { userId: context.auth.uid }),
        },
        payment_intent_data: {
          statement_descriptor: 'CROWN HUB',
          receipt_email: email.trim(),
          transfer_data: { destination: connectAccountId },
        },
      })
      return { url: session.url }
    } catch (err) {
      console.error('createContestantSignupCheckout error:', err)
      throw new functions.https.HttpsError('internal', err.message || 'Could not create checkout.')
    }
  }

  // Free sign-up: create contestant directly
  try {
    const areasSnap = await db.collection('events').doc(eventId).collection('areas').get()
    const areas = areasSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
    const mandatoryAreas = areas.filter((a) => a.mandatory !== false)
    const mandatoryAreaIds = mandatoryAreas.map((a) => a.id)
    const mandatoryPrices = eventData.registrationMandatoryPrices || {}
    const optionals = eventData.registrationOptionals || []
    const selectedOptionalIds = Array.isArray(areaIds) ? areaIds : []
    const optionalAreaIds = Array.isArray(areaIds) ? areaIds : []
    const contestantAreaIds = eventData.registrationEnabled
      ? [...mandatoryAreaIds, ...selectedOptionalIds]
      : [...mandatoryAreaIds, ...optionalAreaIds.filter((id) => mandatoryAreaIds.indexOf(id) === -1)]

    const contestantsSnap = await db.collection('events').doc(eventId).collection('contestants').get()
    const maxOrder = Math.max(-1, ...contestantsSnap.docs.map((d) => d.data().order ?? 999))

    let lineItems = []
    let invoiceCents = 0
    if (eventData.registrationEnabled) {
      for (const area of mandatoryAreas) {
        const priceCents = parseInt(mandatoryPrices[area.id], 10) || 0
        lineItems.push({ name: area.name || 'Mandatory', priceCents })
        invoiceCents += priceCents
      }
      for (const optId of selectedOptionalIds) {
        const opt = optionals.find((o) => o.areaId === optId)
        if (opt) {
          lineItems.push({ name: opt.name || 'Optional', priceCents: opt.priceCents || 0 })
          invoiceCents += (opt.priceCents || 0)
        }
      }
    }

    const registrationRef = eventData.registrationEnabled
      ? db.collection('events').doc(eventId).collection('registrations').doc()
      : null
    const registrationId = registrationRef?.id

    const contestantData = {
      name: (name || '').trim(),
      photoUrl: (photoUrl || '').trim() || null,
      areaIds: contestantAreaIds,
      divisionId: (divisionId || '').trim() || null,
      order: maxOrder + 1,
      signUpEmail: (email || '').trim() || null,
      ...(registrationId && { registrationId }),
    }
    const contestantRef = await db.collection('events').doc(eventId).collection('contestants').add(contestantData)

    if (eventData.registrationEnabled && registrationRef) {
      await registrationRef.set({
        contestantId: contestantRef.id,
        registrationId,
        email: (email || '').trim(),
        phone: null,
        name: (name || '').trim(),
        mandatoryAreaIds,
        optionalAreaIds: selectedOptionalIds,
        invoiceCents,
        lineItems,
        paymentStatus: 'pending',
        checkInStatus: 'open',
        source: 'app_signup',
        linkedUserId: context.auth?.uid || null,
        createdAt: FieldValue.serverTimestamp(),
      })
    }

    const freeOrder = {
      type: 'contestant_signup',
      stripeSessionId: null,
      contestantName: (name || '').trim(),
      contestantEmail: (email || '').trim() || '',
      amountTotal: 0,
      createdAt: FieldValue.serverTimestamp(),
      source: 'free_signup',
    }
    if (context.auth?.uid) freeOrder.userId = context.auth.uid
    await db.collection('events').doc(eventId).collection('orders').add(freeOrder)

    if (eventData.registrationEnabled && registrationId) {
      await sendRegistrationEmail(
        (email || '').trim(),
        eventData.name || 'the event',
        (name || '').trim(),
        registrationId,
        lineItems,
        invoiceCents,
        { eventId, contestantId: contestantRef.id }
      )
      await contestantRef.update({ registrationId })
    } else {
      await sendContestantConfirmation(eventData.name, (email || '').trim(), (name || '').trim(), false)
    }
    return { url: `${base}/e/${eventId}?signup=success&free=1` }
  } catch (err) {
    console.error('createContestantSignupCheckout (free) error:', err)
    throw new functions.https.HttpsError('internal', err.message || 'Could not complete sign-up.')
  }
})

/**
 * Complete contestant sign-up after paid checkout. Call when redirect has session_id.
 * Idempotent: won't create duplicate if session already processed.
 */
exports.completeContestantSignup = functions.https.onCall(async (data, _context) => {
  const { sessionId } = data || {}
  if (!sessionId) {
    throw new functions.https.HttpsError('invalid-argument', 'sessionId required.')
  }
  if (!stripe) {
    throw new functions.https.HttpsError('failed-precondition', 'Stripe not configured.')
  }
  const db = admin.firestore()

  const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['payment_intent'] })
  if (session.payment_status !== 'paid') {
    throw new functions.https.HttpsError('failed-precondition', 'Payment not completed.')
  }
  const meta = session.metadata || {}
  if (meta.type !== 'contestant_signup') {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid session type.')
  }
  const eventId = meta.eventId
  if (!eventId) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing eventId.')
  }

  const completedKey = `signup_${sessionId}`
  const eventRef = db.collection('events').doc(eventId)
  const completedSnap = await eventRef.collection('_meta').doc(completedKey).get()
  if (completedSnap.exists) {
    return { success: true, alreadyProcessed: true }
  }

  const areasSnap = await db.collection('events').doc(eventId).collection('areas').get()
  const areas = areasSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
  const mandatoryAreaIds = areas.filter((a) => a.mandatory !== false).map((a) => a.id)
  let optionalAreaIds = []
  try {
    optionalAreaIds = JSON.parse(meta.areaIds || '[]')
  } catch (_) {
    /* ignore invalid JSON; optionalAreaIds stays [] */
  }
  const contestantAreaIds = [...mandatoryAreaIds, ...optionalAreaIds.filter((id) => mandatoryAreaIds.indexOf(id) === -1)]

  const eventSnap = await eventRef.get()
  const eventData = eventSnap.exists ? eventSnap.data() : {}
  const eventName = eventData.name || ''
  const registrationEnabled = !!eventData.registrationEnabled

  const contestantsSnap = await db.collection('events').doc(eventId).collection('contestants').get()
  const maxOrder = Math.max(-1, ...contestantsSnap.docs.map((d) => d.data().order ?? 999))

  const registrationRef = db.collection('events').doc(eventId).collection('registrations').doc()
  const registrationId = registrationRef.id

  const contestantPayload = {
    name: (meta.name || '').trim(),
    photoUrl: (meta.photoUrl || '').trim() || null,
    areaIds: contestantAreaIds,
    divisionId: (meta.divisionId || '').trim() || null,
    order: maxOrder + 1,
    signUpEmail: (meta.email || '').trim() || null,
    ...(registrationEnabled && { registrationId }),
  }
  if (meta.userId) contestantPayload.linkedUserId = meta.userId

  const contestantRef = await db.collection('events').doc(eventId).collection('contestants').add(contestantPayload)

  if (registrationEnabled) {
    const mandatoryAreas = areas.filter((a) => a.mandatory !== false)
    const mandatoryPrices = eventData.registrationMandatoryPrices || {}
    const optionals = eventData.registrationOptionals || []
    const selectedOptionalIds = optionalAreaIds
    const lineItems = []
    let invoiceCents = 0
    for (const area of mandatoryAreas) {
      const priceCents = parseInt(mandatoryPrices[area.id], 10) || 0
      lineItems.push({ name: area.name || 'Mandatory', priceCents })
      invoiceCents += priceCents
    }
    for (const optId of selectedOptionalIds) {
      const opt = optionals.find((o) => o.areaId === optId)
      if (opt) {
        lineItems.push({ name: opt.name || 'Optional', priceCents: opt.priceCents || 0 })
        invoiceCents += (opt.priceCents || 0)
      }
    }
    await registrationRef.set({
      contestantId: contestantRef.id,
      registrationId,
      email: (meta.email || '').trim(),
      phone: null,
      name: (meta.name || '').trim(),
      mandatoryAreaIds: mandatoryAreas.map((a) => a.id),
      optionalAreaIds: selectedOptionalIds,
      invoiceCents,
      lineItems,
      paymentStatus: 'prepaid',
      checkInStatus: 'open',
      source: 'app_signup',
      linkedUserId: meta.userId || null,
      createdAt: FieldValue.serverTimestamp(),
    })
    await sendRegistrationEmail(
      (meta.email || '').trim(),
      eventName,
      (meta.name || '').trim(),
      registrationId,
      lineItems,
      invoiceCents,
      { eventId, contestantId: contestantRef.id }
    )
  } else {
    await sendContestantConfirmation(eventName, (meta.email || '').trim(), (meta.name || '').trim(), true)
  }

  // Backup order record if webhook did not run
  const ordersWithSession = await eventRef.collection('orders').where('stripeSessionId', '==', sessionId).limit(1).get()
  if (ordersWithSession.empty) {
    const backupOrder = {
      type: 'contestant_signup',
      stripeSessionId: sessionId,
      contestantName: (meta.name || '').trim(),
      contestantEmail: (meta.email || '').trim(),
      amountTotal: session.amount_total || 0,
      createdAt: FieldValue.serverTimestamp(),
      source: 'completeContestantSignup',
    }
    if (meta.userId) backupOrder.userId = meta.userId
    await eventRef.collection('orders').add(backupOrder)
    console.log('Saved contestant signup order (backup) for event', eventId)
  }

  await eventRef.collection('_meta').doc(completedKey).set({ completedAt: FieldValue.serverTimestamp() })

  return { success: true, registrationId: registrationEnabled ? registrationId : null }
})

/**
 * Delete user account and associated data. Irreversible.
 * Cancels Stripe subscription, deletes Firestore user data, removes username claim, deletes Auth user.
 */
exports.deleteUserAccount = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in to delete your account.')
  }
  const uid = context.auth.uid
  const db = admin.firestore()

  const userSnap = await db.collection('users').doc(uid).get()
  const userData = userSnap.exists ? userSnap.data() : {}
  if (!userSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'User record not found.')
  }

  // Cancel Stripe subscription if director has one
  if (stripe && userData.stripeSubscriptionId && userData.directorAccess === 'paid') {
    try {
      await stripe.subscriptions.cancel(userData.stripeSubscriptionId)
      console.log('Cancelled Stripe subscription for user', uid)
    } catch (err) {
      console.warn('Could not cancel Stripe subscription for', uid, err.message)
    }
  }

  // Delete usernames entry
  const usernameKey = (userData.username || '').toLowerCase().replace(/\s+/g, '')
  if (usernameKey) {
    try {
      const unameSnap = await db.collection('usernames').doc(usernameKey).get()
      if (unameSnap.exists && unameSnap.data().userId === uid) {
        await db.collection('usernames').doc(usernameKey).delete()
      }
    } catch (err) {
      console.warn('Could not delete usernames entry:', err.message)
    }
  }

  // Delete userScores (collectionGroup: userId)
  try {
    const userScoresSnap = await db.collectionGroup('userScores').where('userId', '==', uid).get()
    const batch = db.batch()
    userScoresSnap.docs.forEach((d) => batch.delete(d.ref))
    if (!userScoresSnap.empty) await batch.commit()
  } catch (err) {
    console.warn('Could not delete userScores:', err.message)
  }

  // Delete private subcollection
  try {
    const privateSnap = await db.collection('users').doc(uid).collection('private').get()
    const batch = db.batch()
    privateSnap.docs.forEach((d) => batch.delete(d.ref))
    if (!privateSnap.empty) await batch.commit()
  } catch (err) {
    console.warn('Could not delete private profile:', err.message)
  }

  // Delete user posts and nested likes/comments (posts remain on profile until account deleted)
  try {
    const postsSnap = await db.collection('users').doc(uid).collection('posts').get()
    for (const postDoc of postsSnap.docs) {
      const postRef = postDoc.ref
      const [likesSnap, commentsSnap] = await Promise.all([
        postRef.collection('likes').get(),
        postRef.collection('comments').get(),
      ])
      const batch = db.batch()
      likesSnap.docs.forEach((d) => batch.delete(d.ref))
      commentsSnap.docs.forEach((d) => batch.delete(d.ref))
      batch.delete(postRef)
      await batch.commit()
    }
    // Delete event posts where user is director
    const eventPostsSnap = await db.collectionGroup('posts').where('directorId', '==', uid).get()
    for (const postDoc of eventPostsSnap.docs) {
      const postRef = postDoc.ref
      const [likesSnap, commentsSnap] = await Promise.all([
        postRef.collection('likes').get(),
        postRef.collection('comments').get(),
      ])
      const batch = db.batch()
      likesSnap.docs.forEach((d) => batch.delete(d.ref))
      commentsSnap.docs.forEach((d) => batch.delete(d.ref))
      batch.delete(postRef)
      await batch.commit()
    }
  } catch (err) {
    console.warn('Could not delete user posts:', err.message)
  }

  // Delete users doc
  await db.collection('users').doc(uid).delete()

  // Delete Firebase Auth user (must be last)
  try {
    await admin.auth().deleteUser(uid)
    console.log('Deleted user account:', uid)
  } catch (err) {
    console.error('Could not delete Auth user:', err)
    throw new functions.https.HttpsError('internal', 'Could not complete account deletion. Please contact support.')
  }

  return { success: true }
})

/**
 * Admin-only: Delete any user account. Same cleanup as deleteUserAccount but for target userId.
 * Requires admin role. Cannot delete self or other admins.
 */
exports.adminDeleteUser = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in.')
  }
  const adminUid = context.auth.uid
  const targetUid = data?.userId
  if (!targetUid || typeof targetUid !== 'string') {
    throw new functions.https.HttpsError('invalid-argument', 'userId required.')
  }
  if (adminUid === targetUid) {
    throw new functions.https.HttpsError('invalid-argument', 'Cannot delete your own account.')
  }

  const db = admin.firestore()
  const adminSnap = await db.collection('users').doc(adminUid).get()
  const adminRole = adminSnap.exists ? adminSnap.data().role : null
  if (adminRole !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Admin role required.')
  }

  const userSnap = await db.collection('users').doc(targetUid).get()
  const userData = userSnap.exists ? userSnap.data() : {}
  if (!userSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'User not found.')
  }
  if (userData.role === 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Cannot delete admin accounts.')
  }

  // Cancel Stripe subscription if director has one
  if (stripe && userData.stripeSubscriptionId && userData.directorAccess === 'paid') {
    try {
      await stripe.subscriptions.cancel(userData.stripeSubscriptionId)
      console.log('Cancelled Stripe subscription for user', targetUid)
    } catch (err) {
      console.warn('Could not cancel Stripe subscription for', targetUid, err.message)
    }
  }

  // Delete usernames entry
  const usernameKey = (userData.username || '').toLowerCase().replace(/\s+/g, '')
  if (usernameKey) {
    try {
      const unameSnap = await db.collection('usernames').doc(usernameKey).get()
      if (unameSnap.exists && unameSnap.data().userId === targetUid) {
        await db.collection('usernames').doc(usernameKey).delete()
      }
    } catch (err) {
      console.warn('Could not delete usernames entry:', err.message)
    }
  }

  // Delete userScores
  try {
    const userScoresSnap = await db.collectionGroup('userScores').where('userId', '==', targetUid).get()
    const batch = db.batch()
    userScoresSnap.docs.forEach((d) => batch.delete(d.ref))
    if (!userScoresSnap.empty) await batch.commit()
  } catch (err) {
    console.warn('Could not delete userScores:', err.message)
  }

  // Delete private subcollection
  try {
    const privateSnap = await db.collection('users').doc(targetUid).collection('private').get()
    const batch = db.batch()
    privateSnap.docs.forEach((d) => batch.delete(d.ref))
    if (!privateSnap.empty) await batch.commit()
  } catch (err) {
    console.warn('Could not delete private profile:', err.message)
  }

  // Delete user posts and event posts
  try {
    const postsSnap = await db.collection('users').doc(targetUid).collection('posts').get()
    for (const postDoc of postsSnap.docs) {
      const postRef = postDoc.ref
      const [likesSnap, commentsSnap] = await Promise.all([
        postRef.collection('likes').get(),
        postRef.collection('comments').get(),
      ])
      const batch = db.batch()
      likesSnap.docs.forEach((d) => batch.delete(d.ref))
      commentsSnap.docs.forEach((d) => batch.delete(d.ref))
      batch.delete(postRef)
      await batch.commit()
    }
    const eventPostsSnap = await db.collectionGroup('posts').where('directorId', '==', targetUid).get()
    for (const postDoc of eventPostsSnap.docs) {
      const postRef = postDoc.ref
      const [likesSnap, commentsSnap] = await Promise.all([
        postRef.collection('likes').get(),
        postRef.collection('comments').get(),
      ])
      const batch = db.batch()
      likesSnap.docs.forEach((d) => batch.delete(d.ref))
      commentsSnap.docs.forEach((d) => batch.delete(d.ref))
      batch.delete(postRef)
      await batch.commit()
    }
  } catch (err) {
    console.warn('Could not delete user posts:', err.message)
  }

  await db.collection('users').doc(targetUid).delete()

  try {
    await admin.auth().deleteUser(targetUid)
    console.log('Admin deleted user account:', targetUid, 'by', adminUid)
  } catch (err) {
    console.error('Could not delete Auth user:', err)
    throw new functions.https.HttpsError('internal', 'Could not complete account deletion.')
  }

  return { success: true }
})
