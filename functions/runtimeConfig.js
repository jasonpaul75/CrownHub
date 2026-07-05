'use strict'

/**
 * Configuration for Cloud Functions: prefer process.env (Secret Manager / GCP env in 2nd gen, or
 * manually set env on 1st gen). Falls back to deprecated functions.config() only when an env
 * var is unset (see FUNCTIONS_CONFIG_MIGRATION.md).
 */
const functions = require('firebase-functions')

let legacyConfigWarningLogged = false

function readEnvOrLegacy(envKey, configSection, configKey, defaultValue = '') {
  const fromEnv = process.env[envKey]
  if (fromEnv !== undefined && fromEnv !== null && String(fromEnv) !== '') {
    return String(fromEnv)
  }
  try {
    const cfg = functions.config()
    const legacy = cfg[configSection]?.[configKey]
    if (legacy !== undefined && legacy !== null && String(legacy) !== '') {
      if (!legacyConfigWarningLogged) {
        console.warn(
          '[runtimeConfig] Using legacy functions.config() for at least one value. ' +
            'Set process.env variables (or migrate to 2nd gen + Secret Manager). See FUNCTIONS_CONFIG_MIGRATION.md.'
        )
        legacyConfigWarningLogged = true
      }
      return String(legacy)
    }
  } catch (_) {
    // Emulator or environments without runtime config
  }
  return defaultValue
}

const stripeSecret = readEnvOrLegacy('STRIPE_SECRET_KEY', 'stripe', 'secret')
const webhookSecret = readEnvOrLegacy('STRIPE_WEBHOOK_SECRET', 'stripe', 'webhook_secret')
const priceId = readEnvOrLegacy('STRIPE_PRICE_ID', 'stripe', 'price_id')
const oneTimePriceId = readEnvOrLegacy('STRIPE_ONE_TIME_PRICE_ID', 'stripe', 'one_time_price_id')
const connectClientId = readEnvOrLegacy('STRIPE_CONNECT_CLIENT_ID', 'stripe', 'connect_client_id')
const resendApiKey = readEnvOrLegacy('RESEND_API_KEY', 'resend', 'api_key')
const resendFrom = readEnvOrLegacy('RESEND_FROM', 'resend', 'from')
const resendSupportTo = readEnvOrLegacy('RESEND_SUPPORT_TO', 'resend', 'support_to')
const appUrl = readEnvOrLegacy('APP_URL', 'app', 'url', '')
const twilioAccountSid = readEnvOrLegacy('TWILIO_ACCOUNT_SID', 'twilio', 'account_sid')
const twilioAuthToken = readEnvOrLegacy('TWILIO_AUTH_TOKEN', 'twilio', 'auth_token')
const twilioFromNumber = readEnvOrLegacy('TWILIO_FROM_NUMBER', 'twilio', 'from_number')

module.exports = {
  stripeSecret,
  webhookSecret,
  priceId,
  oneTimePriceId,
  connectClientId,
  resendApiKey,
  resendFrom,
  resendSupportTo,
  appUrl,
  twilioAccountSid,
  twilioAuthToken,
  twilioFromNumber,
}
