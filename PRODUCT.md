# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Guests at Michelle & Benjo's wedding (Friday, December 18, 2026, Merryland Pavilion). They arrive from a QR code or a shared link, mostly on phones, often mid-celebration with little patience. Ages and tech comfort vary widely, from teenagers to grandparents. No login.

## Product Purpose

Let every guest drop the photos they took into one shared Google Drive folder in a few taps, and let everyone browse and download all photos afterward. Success is that nobody has to explain it and the couple ends up with every guest's photos in one place.

## Positioning

This is the couple's own photo page, part of the same invitation family as the RSVP site at https://mb-rsvp-1218.netlify.app/. It should feel like the same wedding, not a generic upload widget.

## Operating Context

Static Astro site. Photos are stored in the couple's Google Drive through a Google Apps Script web app. Pages: `/` (upload) and `/gallery` (browse, view, download). Uploads are images only, up to 20 MB each.

## Capabilities and Constraints

- Upload many photos at once with per-file status and retry.
- Gallery with thumbnail grid, full-screen viewer, download of originals.
- Fetch-based upload has no real progress percent, so progress is indeterminate.
- Copy is in English. Couple names: Michelle & Benjo.

## Brand Commitments

The visual identity must follow the RSVP site https://mb-rsvp-1218.netlify.app/: deep emerald, gold and ivory, Cormorant Garamond for display and Jost for UI text, wide-tracked uppercase eyebrows, gold-topped white cards. Binding, stated by the user.

## Evidence on Hand

The RSVP site (live) provides tokens, type and tone. No logo files are in this repo. Do not invent photos of the couple or testimonials.

## Product Principles

- One obvious action per screen. A guest should never wonder what to tap.
- Quiet and warm, never salesy. The photos are the point.
- Work well one-handed on a phone first, desktop second.
- Say clearly when something failed and what to do next.

## Accessibility & Inclusion

Large touch targets and readable contrast for older guests. Gold on ivory must not carry essential text.
