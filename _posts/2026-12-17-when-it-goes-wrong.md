---
title: "When it goes wrong: jams, cables and a bent hotend"
chapter: 11
date: 2026-12-17 20:05:00 +1100
when: Late November – early December 2026
printers: [Trevor, Bob, Manny]
filament: Whatever was loaded at the time
colour: "#e5484d"
card_image: /assets/photos/trevor-hotend-front.jpg
summary: Nobody posts their failures. Here are mine, and what each one taught me.
---
Six months, three printers and a lot of hours. Things have broken. None of it has stopped me for long, and each one taught me something.

## Filament stuck at the AMS hub

The AMS Lite feeds each roll through a PTFE tube to a hub, and from there to the print head. More than once, filament got stuck in the tubes at the hub. Each time, the jam had to be cleared before that roll would feed again.

## Torn sensor cables

I tore the filament sensor cable on Trevor, then Manny, then Bob. [That story has its own post](/three-torn-cables/). Bambu Lab support sent replacement cables free of charge, which counts for a lot when you've got three of their printers.

## Bob's "tangled" error

Bob started throwing a "tangled" error. After a filament cut, the reload would catch at the hub on one particular port.

The useful discovery was that **the fault follows the port, not the tube.** Swap the tubes around and the problem stays at the same port. That points at the hub, not the filament.

The likely cause is how it's mounted. Bob's AMS sits overhead, and when the print head parks the tubes pull the hub sideways. The fix is a brace that keeps the hub upright so it can't tilt. All three printers have one now.

<div class="gallery">
  <figure><img src="/assets/photos/hub-brace-bob.jpg" alt="A green brace on top of Bob's print head, clipped around the AMS hub where the filament tubes go in"><figcaption>Bob's brace, in green.</figcaption></figure>
  <figure><img src="/assets/photos/hub-brace-manny.jpg" alt="An orange brace on top of Manny's print head, holding the AMS hub upright"><figcaption>Manny's, in orange.</figcaption></figure>
  <figure><img src="/assets/photos/hub-brace-trevor.jpg" alt="A purple brace on top of Trevor's print head, holding the AMS hub upright, with a spare white tube hanging beside it"><figcaption>Trevor's, in purple, with a spare tube beside it.</figcaption></figure>
</div>

That's ended the tangle errors, for the most part. Some filament is just badly wound, and no brace will fix that. The other part of the plan is longer PTFE tubes than the stock ones (about 700 mm), so there's slack instead of tension. So far only Manny has them.

The extra PTFE tube on Trevor isn't a mistake. It's for an external spool, which I use now and then for specific jobs.

<figure class="photo" style="max-width: 520px"><img src="/assets/photos/trevor-external-spool.jpg" alt="Trevor's empty white external spool holder, mounted behind the printer next to a purple cable chain"><figcaption>Trevor's external spool holder, waiting for its next job.</figcaption></figure>

## A firmware update that broke things

After one firmware update, Bob and Trevor started failing to connect and download jobs. I rolled both back to the previous firmware and they worked normally again straight away. Worth remembering before updating all three printers at once.

## Trevor's bad day

This is the big one. One day in December, a 40-minute print on Trevor lost first-layer adhesion. The loose print wrapped itself around the hotend heater assembly and bent it backwards.

<div class="gallery">
  <figure><img src="/assets/photos/trevor-hotend-front.jpg" alt="Trevor's hotend from the front, the heater assembly bent back and coated in white PLA"><figcaption>From the front. The heater assembly is bent back and coated in PLA.</figcaption></figure>
  <figure><img src="/assets/photos/trevor-hotend-side.jpg" alt="Side view of the bent heater assembly with strands of PLA hanging off it"><figcaption>From the side, with strands of PLA hanging off it.</figcaption></figure>
  <figure><img src="/assets/photos/trevor-hotend-blobs.jpg" alt="A hand holding two blobs of white and blue PLA under the damaged hotend, with the word Joy written on the photo"><figcaption>What came off it. Joy.</figcaption></figure>
</div>

On the same day, I tore Bob's filament sensor cable while fitting a brace to his AMS hub. Trevor wasn't going anywhere, so [he gave Bob his](/three-torn-cables/#trevor-the-donor).

Bambu's position is that the hotend is a consumable part, so it isn't covered by warranty. That's fair enough, but it means buying a new one.

<figure class="photo"><img src="/assets/photos/trevor-heater-assembly.jpg" alt="The damaged heater assembly held up in the garage, with printers and shelves behind it"><figcaption>The heater assembly, out of the printer.</figcaption></figure>

## The adhesion checklist

Trevor's accident came from one bad first layer. When a first layer won't stick, this is the order I work through:

1. **Z-offset.** Is the nozzle actually the right distance from the plate?
2. **Bed levelling.** Run it again.
3. **Clean plate.** Isopropyl alcohol, or warm soapy water to properly degrease it.
4. **Glue stick.** Only after all of the above.

Glue is the last step, not the first. ([Manny got there in July](/manny-wont-stick/).) If you start with glue, you hide the real problem.

<div class="callout">
<span class="callout-label">Lesson 11</span>
<p>The first layer decides everything. If it doesn't look right, stop the print before it becomes a bigger problem.</p>
</div>
