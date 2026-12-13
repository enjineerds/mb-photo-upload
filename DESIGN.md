---
name: Michelle & Benjo Wedding Photos
description: Emerald, gold and ivory invitation-family styling shared with the RSVP site.
colors:
  emerald-deep: "#0b3d2e"
  emerald: "#175c43"
  emerald-soft: "#2c7a5b"
  gold: "#c7a252"
  gold-soft: "#e8d9ae"
  ink: "#14120f"
  ivory: "#fbf8f2"
  ivory-dim: "#f1ece0"
  muted: "#6b6a62"
  muted-soft: "#8a8980"
  mint-text: "#cfe4d9"
typography:
  display:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "clamp(3rem, 9vw, 6rem)"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "1.9rem"
    fontWeight: 500
  body:
    fontFamily: "Jost, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Jost, system-ui, sans-serif"
    fontSize: "0.72rem"
    fontWeight: 500
    letterSpacing: "0.35em"
rounded:
  sm: "2px"
spacing:
  sm: "14px"
  md: "28px"
  lg: "56px"
components:
  card:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "44px 32px"
---

# Design System: Michelle & Benjo Wedding Photos

## Overview

Same invitation family as the RSVP site at mb-rsvp-1218.netlify.app. Formal, warm and unhurried. A compact emerald band carries the names; a white card overlaps it and holds the one action. Source of truth for brand tokens is the RSVP site's `style.css`. Implemented in `src/styles/brand.css`.

## Colors

Emerald gradient (`#175c43` to `#0b3d2e`) for the band, gold for rules, the ampersand and progress, warm ivory-dim page ground, white cards. Buttons are deep emerald with a soft-gold label. Gold on ivory is decoration only, never essential text.

## Typography

Cormorant Garamond for names, headings and numerals. Jost for UI text. Eyebrows and tabs are Jost uppercase with wide tracking. Italic Cormorant for the ampersand.

## Layout

Single centered column, 40rem max. Names on one line. Tabs are a segmented control inside the band. The upload card overlaps the band by 3rem.

## Elevation & Depth

Flat. Depth comes from the overlap, a 2px gold top border on cards and thin ivory hairlines. No drop shadows.

## Shapes

Nearly square: 2px radius on cards, tabs and buttons.

## Components

Card: white, 1px ivory-dim border, 2px gold top border. Primary button: deep emerald, soft-gold wide-tracked uppercase label, 48px minimum height. Tabs: translucent emerald track with gold hairline, active tab ivory with emerald text.

## Do's and Don'ts

- Do keep gold to rules, the ampersand and small accents.
- Don't use rounded pill buttons or soft shadows.
- Don't put gold text on ivory for anything a guest must read.
