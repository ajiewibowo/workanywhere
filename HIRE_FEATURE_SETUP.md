# /hire Feature Setup Guide

## Overview
The `/hire` feature allows employers to pay $199 via Stripe to post a remote job listing on WorkAnywhere.pro for 30 days.

## Features Implemented
- ✅ Job posting form with all required fields
- ✅ Stripe Checkout integration
- ✅ Success page after payment
- ✅ Two-column layout (form + pricing/FAQ)
- ✅ Optional highlight upgrade (+$49)
- ✅ Clean, responsive UI with shadcn/ui components
- ✅ Error handling and validation
- ✅ Stripe webhook for automatic payment status updates

## Files Created

### 1. Pages
- **`app/hire/page.tsx`** - Main job posting form
- **`app/hire/success/page.tsx`** - Payment success confirmation

### 2. API Routes
- **`app/api/hire/create-session/route.ts`** - Stripe Checkout Session creation
- **`app/api/hire/session/route.ts`** - Debug endpoint to view session metadata
- **`app/api/stripe/webhook/route.ts`** - Stripe webhook handler for payment status updates

### 3. UI Components (new)
- **`app/components/ui/checkbox.tsx`** - Checkbox component
- **`app/components/ui/textarea.tsx`** - Textarea component

### 4. Configuration
- **`.env.example`** - Updated with Stripe variables
- **`.env.local`** - Updated with Stripe configuration section

## Stripe Setup Instructions

### Step 1: Create Stripe Account
1. Go to [https://dashboard.stripe.com/register](https://dashboard.stripe.com/register)
2. Sign up or log in to your Stripe account

### Step 2: Get API Keys
1. Navigate to [https://dashboard.stripe.com/apikeys](https://dashboard.stripe.com/apikeys)
2. Copy your **Secret key** (starts with `sk_test_` for test mode or `sk_live_` for production)
3. Add it to `.env.local`:
   ```env
   STRIPE_SECRET_KEY=sk_test_your_actual_key_here
   ```

### Step 3: Create Product & Price
1. Go to [https://dashboard.stripe.com/products](https://dashboard.stripe.com/products)
2. Click **"+ Add product"**
3. Fill in the details:
   - **Name**: Remote Job Posting (30 Days)
   - **Description**: Post a remote job listing on WorkAnywhere.pro for 30 days
   - **Price**: $199.00 USD
   - **Billing period**: One-time
4. Click **"Save product"**
5. Copy the **Price ID** (starts with `price_`)
6. Add it to `.env.local`:
   ```env
   STRIPE_JOB_POSTING_PRICE_ID=price_your_actual_price_id_here
   ```

### Step 4: Configure Site URL
Update the site URL in `.env.local`:

For development:
```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

For production:
```env
NEXT_PUBLIC_SITE_URL=https://workanywhere.pro
```

### Step 5: Set Up Stripe Webhook (Required for Auto-Update Payment Status)
1. Go to [https://dashboard.stripe.com/webhooks](https://dashboard.stripe.com/webhooks)
2. Click **"+ Add endpoint"**
3. Configure the webhook:
   - **Endpoint URL**: 
     - Development (using Stripe CLI): Use `stripe listen --forward-to localhost:3000/api/stripe/webhook`
     - Production: `https://workanywhere.pro/api/stripe/webhook`
   - **Events to send**: Select `checkout.session.completed`
4. Click **"Add endpoint"**
5. Copy the **Signing secret** (starts with `whsec_`)
6. Add it to `.env.local`:
   ```env
   # Stripe Webhook secret (from Stripe Dashboard → Developers → Webhooks)
   STRIPE_WEBHOOK_SECRET=whsec_your_actual_secret_here
   ```

**Note**: For local development, you can use Stripe CLI to forward webhooks:
```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```
The CLI will display a webhook signing secret that you can use in `.env.local` for local testing.

## Testing the Feature

### Test Mode (Development)
1. Use test API keys from Stripe (starting with `sk_test_`)
2. Navigate to `http://localhost:3000/hire`
3. Fill out the form
4. Use Stripe test card numbers:
   - **Success**: `4242 4242 4242 4242`
   - **Decline**: `4000 0000 0000 0002`
   - **Requires authentication**: `4000 0025 0000 3155`
   - Use any future expiry date (e.g., 12/34)
   - Use any 3-digit CVC (e.g., 123)
   - Use any ZIP code (e.g., 12345)

### Production Mode
1. Switch to live API keys (starting with `sk_live_`)
2. Update `NEXT_PUBLIC_SITE_URL` to production URL
3. Test with real payment methods

## Form Fields

### Required Fields
- **Company Name** - Name of the hiring company
- **Job Title** - Position title
- **Apply URL** - Where candidates should apply
- **Company Email** - For invoice and confirmation

### Optional Fields
- **Tags/Keywords** - Comma-separated tags (e.g., "React, TypeScript, Remote")
- **Job Description** - Full job description
- **Receive by email** - Get notified of applications
- **Highlight with brand color (+$49)** - Make listing stand out

## Flow Diagram

```
User fills form
    ↓
Clicks "Post a remote job – $199"
    ↓
POST /api/hire/checkout
    ↓
Stripe Checkout Session created
    ↓
User redirected to Stripe
    ↓
User completes payment
    ↓
Success → /hire/success?session_id=xxx
Cancel → /hire?canceled=1
```

## Metadata Stored in Stripe

When a checkout session is created, the following metadata is attached:

```javascript
{
  companyName: "Acme Inc.",
  jobTitle: "Senior Frontend Engineer",
  tags: "React, TypeScript, Remote",
  applyUrl: "https://acme.com/careers/apply",
  companyEmail: "hiring@acme.com",
  receiveByEmail: "true",
  highlightWithColor: "false",
  hasDescription: "true"
}
```

## Debug Endpoint

For easy manual review of job submissions, use the debug endpoint:

**Usage**: `/api/hire/session?id=cs_test_xxxxx`

**Example**:
```
http://localhost:3000/api/hire/session?id=cs_test_a1b2c3d4e5f6g7h8
```

**Response**:
```json
{
  "id": "cs_test_a1b2c3d4e5f6g7h8",
  "status": "complete",
  "payment_status": "paid",
  "amount_total": 19900,
  "currency": "usd",
  "customer_email": "hiring@acme.com",
  "metadata": {
    "companyName": "Acme Inc.",
    "jobTitle": "Senior Frontend Engineer",
    "tags": "React, TypeScript, Remote",
    "applyUrl": "https://acme.com/careers/apply",
    "companyEmail": "hiring@acme.com",
    "receiveByEmail": "true",
    "highlightWithColor": "false"
  },
  "line_items": [
    {
      "description": "Remote Job Posting (30 Days)",
      "amount_total": 19900,
      "currency": "usd",
      "quantity": 1
    }
  ]
}
```

This endpoint allows you to quickly inspect job details after payment without logging into Stripe Dashboard.

## Payment Status Flow

When a payment is completed:

1. Stripe sends `checkout.session.completed` event to `/api/stripe/webhook`
2. Webhook handler automatically updates `pending_job_posts` table:
   - Sets `stripe_payment_status = 'paid'`
   - Updates `stripe_session_id` if needed
3. Admin dashboard (`/admin/job-posts`) automatically shows "paid" badge

**Note**: The webhook uses `job_post_id` from session metadata (set during checkout session creation) to identify the correct row in `pending_job_posts`.

## Future Enhancements

### Recommended Additions
1. **Stripe Webhook** - Auto-create job postings on successful payment
2. **Company Logo Upload** - Allow logo upload (use existing Logo.dev integration)
3. **Edit Form** - Allow employers to edit job after posting
4. **Analytics** - Track conversion rates
5. **Email Notifications** - Automated confirmation emails
6. **Job Preview** - Show preview before payment

### Webhook Implementation ✅
Webhook is implemented at `app/api/stripe/webhook/route.ts`:
- Listens for `checkout.session.completed` events
- Automatically updates `stripe_payment_status` to `'paid'` in `pending_job_posts` table
- Uses `job_post_id` from session metadata for reliable matching

## Styling & Brand

- **Primary color**: `emerald-500` (#10b981)
- **Layout**: Two-column grid on desktop, stacked on mobile
- **Components**: shadcn/ui with Tailwind CSS
- **Tone**: Professional, credible, no overclaiming

## Support

For questions or issues:
- Email: hello@workanywhere.pro
- Documentation: This file

## Security Notes

- ⚠️ Never commit `.env.local` to Git
- ⚠️ Use test keys in development
- ⚠️ Validate all input on both client and server
- ⚠️ Implement rate limiting for production
- ⚠️ Set up Stripe webhook signature verification when implementing webhooks

## Deployment Checklist

Before deploying to production:

- [ ] Switch to Stripe live keys
- [ ] Update `NEXT_PUBLIC_SITE_URL` to production domain
- [ ] Create live product and price in Stripe
- [ ] Test with real payment
- [ ] Set up proper error monitoring
- [ ] Configure email notifications
- [ ] Add terms and conditions link
- [x] Set up webhook endpoint ✅
- [ ] Add security headers
- [ ] Configure rate limiting

---

**Last Updated**: 2025-11-10
**Version**: 1.0.0
**Status**: Ready for testing
