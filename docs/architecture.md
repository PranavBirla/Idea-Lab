# Saajha — System Architecture

## Overview
Saajha is a modular monolithic peer-to-peer (P2P) rental marketplace built for India (initial launch city: Bhopal, currency: INR ₹, timezone: `Asia/Kolkata`).

## Architecture Style
- **Modular Monolith**: Thin Express controllers delegate to domain services under `server/src/modules/*`.
- **Frontend**: React + Vite SPA styled with Tailwind CSS, using React Router, TanStack Query for server state, React Hook Form + Zod for forms, Leaflet + OpenStreetMap for neighborhood maps, and Socket.IO client for real-time updates.
- **Backend**: Node.js + Express + Mongoose (MongoDB), JWT in HTTP-only cookies with `tokenVersion` invalidation, Zod validation, Helmet, CORS, rate limiting, and NoSQL operator sanitization.
- **Background Jobs**: BullMQ + Redis (`REDIS_URL`), with an automatic safe in-process interval fallback when Redis is not configured.
- **Real-time**: Socket.IO authenticated via HTTP-only session cookies for booking conversations and live notifications.
- **File Storage**: Cloudinary via Multer memory storage with MIME/size enforcement and private vs public access control (safe local fallback in development).
- **Email**: Resend transactional email service (safe console preview fallback in development).

## Privacy & Trust Boundaries
- Exact residential addresses (`pickupLocation.exactAddress`) and exact coordinates (`pickupLocation.exactCoordinates`) are stored privately and stripped from public listing queries.
- Public listings expose only `pickupLocation.area`, `city`, and rounded `approximateLocation` coordinates (~400m precision).
- Exact pickup addresses are revealed to borrowers only after a booking reaches `CONFIRMED` or later.
- No fake Aadhaar verification or raw Aadhaar/biometric storage.
- No fake wallet or escrow custody: deposits are tracked transparently as status records only.

