# LearnLynk Technical Assessment

**Submitted by:** Bipin Kumar  
**Video Walkthrough:** https://youtu.be/ArGIiUePE9M

## 🚀 Project Overview
This repository contains the implementation for the Backend Technical Assessment. The solution is architected to prioritize data integrity, security, and a "zero-latency" user experience.

### 📂 Repository Structure
* `database/schema.sql`: Complete PostgreSQL schema with RLS policies and performance indexes.
* `supabase/functions/create-task/index.ts`: Deno-based Edge Function for type-safe task creation.
* `frontend/app/dashboard/page.tsx`: Next.js page utilizing React Query v5 for optimistic UI updates.

---

## 🧠 Architecture & Design Decisions

### 1. Database Performance Strategy
I noticed the requirements mentioned filtering leads by "Stage" and sorting by "Created Date" frequently. To prevent full table scans as the dataset grows, I implemented a **Composite Index** on `(stage, created_at)`. This ensures dashboard queries remain $O(\log n)$ even at scale.

### 2. Security (Row Level Security)
For the authorization logic, I needed to handle a complex "Team OR Owner" permission model. Instead of doing this in application logic, I moved it to the database layer using **RLS Policies**. I utilized a semi-join `EXISTS` clause to check team membership, which avoids heavy join operations on every single read query.

### 3. Frontend UX (Optimistic Updates)
Rather than showing a loading spinner when a user completes a task, I implemented **Optimistic Updates** using React Query. The UI updates instantly when the button is clicked, and the server sync happens in the background. If the request fails, the UI automatically rolls back. This mimics the snappy feel of native desktop applications.

---

## 💳 Stripe Integration Approach (Section 5)

**Task:** Explanation of Stripe Checkout implementation for application fees.

> I would implement a backend endpoint to initialize a **Stripe Checkout Session**, embedding the specific `application_id` within the session's `metadata` object. Upon client-side redirection and subsequent payment, I would strictly rely on a **Webhook Endpoint** listening for the `checkout.session.completed` event rather than trusting the client-side success URL.
>
> This endpoint would first verify the `Stripe-Signature` header to ensure the request genuinely originated from Stripe. Once verified, it would extract the `application_id` from the metadata and execute a database transaction to update the application status to 'paid'. This architecture ensures data integrity even if the user closes their browser immediately after payment and uses **idempotency keys** to prevent duplicate processing of the same webhook event.

---

## 🛠️ How to Run

1.  **Database Setup:**
    Run the content of `database/schema.sql` in the Supabase SQL Editor.

2.  **Edge Function:**
    Navigate to `supabase/functions/create-task` and run via Deno or deploy to Supabase.
    *Note:  The code is production-ready for the Supabase Edge Runtime.*

3.  **Frontend:**
    This is a standalone page component located at `frontend/app/dashboard/today/page.tsx`. It assumes a standard Next.js App Router setup with TanStack Query configured.