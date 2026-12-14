---
version: alpha
name: <site>-design-system
description: <one sentence: the brand's visual world and its signature, as built>

# Delete any token this site doesn't use. Proportions are measured, not assumed.
colors:
  ground: "<#hex>"          # <share>% of the surface
  ground-alt: "<#hex>"      # only if the site changes ground, and why
  ink: "<#hex>"             # body text on ground
  ink-muted: "<#hex>"       # secondary text; tinted, never plain grey
  brand: "<#hex>"           # <share>%: the brand's own color, and where
  accent: "<#hex>"          # <share>%: its one job
  signal: "<#hex>"          # one job only (e.g. data, or problems)
  on-brand: "<#hex>"

typography:
  display:
    fontFamily: "<Display face>, <fallbacks>"
    fontSize: <px or clamp()>
    fontWeight: <n>
    lineHeight: <n>
    letterSpacing: <em>
  heading:
    fontFamily: "<face>"
    fontSize: <px>
    fontWeight: <n>
    lineHeight: <n>
  body:
    fontFamily: "<Body face>, <fallbacks>"
    fontSize: <px>
    lineHeight: <n>
  caption:
    fontFamily: "<face>"
    fontSize: <px>
    lineHeight: <n>

spacing:
  section-y: <px, desktop>
  section-y-phone: <px>
  gutter: <px>
  container: <px>

rounded:
  control: <px or 9999px>
  card: <px>
  media: <px>
---

## Overview

<Two or three sentences: what the site is, the idea sentence, and the signature device. What someone should recognize with the logo covered.>

## Colors

<Each token's role and proportion. Where the accent may appear and where it may not. Which sections are dark and which light, and why.>

## Typography

<Each face with its source, licence and the reason it fits this brand; roles; the scale at 1440 and 390 (two or three sizes doing the visible work); tracking and leading. Where a second face appears, and why it is earned.>

## Layout

<The grid, set from the content's frames: columns, gutters, margins and the spacing unit at 1440 and 390. Section rhythm, the shared left edges. How the phone layout differs, not just shrinks.>

## Elevation and depth

<Tone steps between surfaces; which elements float and get a shadow; layered depth in the hero.>

## Motion

<The motion line: duration range, distance and curve, with the reason from how the brand's real thing moves. The intro, if there is one, and the moments that break the line on purpose.>

## Components

<Navbar (and how it adapts to dark and light sections), buttons, the primary call to action, cards or tiles, forms, the footer. States: hover, focus, loading, error, empty.>

## Signature moments

<Each one: what happens, where, how it behaves with reduced motion, and the files that implement it.>

## Brand exceptions

<Devices that would read as generated elsewhere but are earned here, each with the brand material or owner decision behind it.>

## Do's and don'ts

### Do
- <…>

### Don't
- <…>

## Responsive behavior

| Width | What changes |
| --- | --- |
| ≥ 1440 | <…> |
| 1024–1439 | <…> |
| 768–1023 | <…> |
| < 768 | <…> |

## Iteration guide

1. Work on one component or section at a time.
2. Reference tokens by name (`{colors.accent}`), never raw values.
3. Keep the signature moments; extend the system before inventing a new device.
4. Update this file when the system changes.
