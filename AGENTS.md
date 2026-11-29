
- The public /equipment page lives in src/features/equipment with styles scoped under .eb-equipment; it must not use the app theme or shared UI components, so it matches earthbond.co without affecting other pages.
- Equipment order alerts post to Google Chat via the GOOGLE_CHAT_WEBHOOK_URL secret from notifyEquipmentOrder; PDFs are stored in the private equipment-orders bucket and shared as 90-day signed links. Why: no email domain wanted, and Chat webhooks cannot take attachments.
