# Sripada

Standalone Next.js app for the Sripada birth chart experience, created alongside the Flutter app.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

The first screen carries over the Flutter birth details form styling and provides responsive South and North Indian chart layouts with analysis tabs. The Flutter implementation uses Swiss Ephemeris (`sweph`) for planetary positions; this web app currently has the form and chart presentation only. The planetary calculation engine and the detailed analysis behind those tabs still need to be ported before the chart can show calculated results.
