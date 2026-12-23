---
title: Trevor prints thin air
chapter: 17
date: 2026-12-22 21:30:00 +1100
when: December 2026
printers: [Trevor]
filament: Jayo/Sovol Silk PLA
colour: "#ff6b3d"
card_image: /assets/photos/trevor-unfinished-ankylosaurus.jpg
summary: A new hotend, a new sensor, and a printer that kept going with nothing coming out. Then, finally, a Benchy.
---
When we last left Trevor, he had a [bent hotend and a coating of PLA](/when-it-goes-wrong/). Since then he's had a new hotend and a new filament sensor. That should have been the end of it.

It wasn't. Trevor started **air printing**. Partway through a silk print the filament would stop coming out, and he'd carry on without it, carefully printing nothing at all. No error and no warning.

<figure class="photo"><img src="/assets/photos/trevor-unfinished-ankylosaurus.jpg" alt="An unfinished blue and purple Ankylosaurus skull, with its snout missing and ragged layers where the filament stopped"><figcaption>Trevor's Ankylosaurus skull. So very close to the end when the filament stopped.</figcaption></figure>

## Ruling things out

I worked through it with Claude, one suspect at a time:

1. **The silk profile.** Silk doesn't like being pushed too fast, so the speed limit was the first thing to check. Mine was already set to 7.5 mm³/s, which is where it should be.
2. **The AMS Lite.** I took it out of the picture and fed the silk from the external spool holder. He still printed air.
3. **The extruder.** Pressing the extrude button by hand worked every time. That was the confusing part, because he only failed during a real print.

## The clue

The best clue was the end of the filament. When I pulled it out, it was folded over on itself like a squashed spring. That's what happens when soft filament is pushed against something that won't let it through.

So the hotend was the suspect again, even though it was nearly new. I fitted another brand new one.

Then Trevor threw an error saying he couldn't extrude. I heated him to 250°C, pressed the button, and the filament came out with no problem at all. These faults are frustrating.

## The Benchy

Next I printed a Benchy, the little boat everyone uses as a test print.

It came out clean, and in silk, the same type of filament that had been failing all night.

## Is he fixed?

Probably. The best guess is that the previous hotend was partly blocked. It could let a little filament through when I pressed a button, but it couldn't keep up with a whole print.

A Benchy is a short print, though. The real test is the file that kept failing, and that's next on Trevor's plate.

**Update, 23 December:** he did it. Trevor printed the Ankylosaurus skull all the way to the end, [and he had to survive a power cut to do it](/three-prints-one-breaker/).

<div class="callout">
<span class="callout-label">Lesson 17</span>
<p>When the filament stops, look at the end of it before you change any settings. And don't rule out a part just because it's new.</p>
</div>
