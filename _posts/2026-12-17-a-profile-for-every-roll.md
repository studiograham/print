---
title: A hundred rolls, and a profile for every one
chapter: 5
date: 2026-12-17 20:03:00 +1100
when: Then – now
printers: [Trevor, Bob, Manny]
filament: Jayo, Elegoo, eSUN, CC3D, Bambu and more
colour: "#f5c542"
card_image: /assets/photos/custom-filaments-card.png
summary: How three rolls became more than a hundred, and why each one gets its own settings.
---
Three rolls of filament in June. More than a hundred by December. Jayo, Elegoo, eSUN, CC3D, Bambu and a few others, in silk, matte, marble, wood, glow-in-the-dark, glitter and clear.

Every brand and material prints a little differently, so every roll gets its own **filament profile** in Bambu Studio.

## How I build a profile

1. **Start from the data sheet.** The manufacturer's technical data sheet (TDS) has the recommended temperatures and speeds.
2. **Use "Save As".** In Bambu Studio you can't edit the built-in profiles directly. Pick the closest existing profile, change what you need, and save it as a new one.
3. **Test it.** Run a small print with the new profile before trusting it with a long job.

Bambu's own rolls are the easy ones. They tell the AMS what they are when you load them, so they don't need a profile from me.

## A few of my settings

These are where I've landed for the ones I use most. Treat them as starting points, not gospel.

| Filament | Nozzle | Bed | Max flow |
|---|---|---|---|
| Jayo PLA+ | 220 °C | 65 °C | 21 mm³/s |
| Jayo PLA (standard) | 205 °C | 60 °C | 21 mm³/s |
| Jayo Matte HS PLA | 240 °C | 65 °C | 30 mm³/s |
| Silk PLA | 220 °C first layer, then 215 °C | 65 °C | 18 mm³/s |
| Elegoo PLA+ | 215 °C | 65 °C | 21 mm³/s |
| Jayo Wood PLA | 200 °C | 60 °C | 15 mm³/s |
| eSUN Glow in the Dark | 220 °C | 60 °C | 16 mm³/s |

## The rules I've picked up

**Silk PLA: fan at 80%, not 100%.** Standard PLA wants full cooling from the second layer. Silk has additives that give it the shine, and at 100% fan the layers can delaminate. I lock the fan at 80% for both minimum and maximum.

**PETG on textured PEI: use glue stick, but not for grip.** PETG sticks to PEI *too* well and can pull pieces out of the plate when you take the print off. A thin layer of glue stick works as a release layer.

**Some filaments wear out nozzles.** Wood, glow-in-the-dark and anything with glitter or sparkle contain particles that are abrasive and slowly wear down a brass nozzle. Marble probably does too. A short print is fine, but for a long run of those I'd use a hardened steel nozzle.

**Clear filament shows everything.** It's actually quite forgiving to print, but every bit of stringing and every fingerprint on the plate shows up in the finished part.

**Not all spools are wound equally.** Out of everything I've bought, Elegoo rolls are the most neatly wound, better than Bambu's own. Bambu's winding isn't great, but the AMS copes with it fine.

## Keeping track of it all

A hundred rolls is too many to remember. They live on a wheeled four-tier rack that holds 50 spools and they're all logged in **Bambu Handy** so I can check what I have from my phone.

<div class="callout">
<span class="callout-label">Lesson 05</span>
<p>The data sheet is your starting point. A new profile isn't finished until it's printed something.</p>
</div>
