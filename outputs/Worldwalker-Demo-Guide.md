# Worldwalker — Supervisor Demo Guide

## A short introduction

“This is an experimental card-game prototype that uses deployment time instead of a conventional mana cost. Several cards can deploy in parallel, so the aim is to explore timing, sequencing and the risk of missing a turn deadline. This version uses alternating turns and tactical pause to make planning more manageable. I am testing whether this creates interesting decisions without excessive time pressure.”

Parallel deployment does not make time a shared, additive budget like mana. The intended constraint is when effects become available and whether cards finish before the turn ends. The prototype explores this trade-off; it does not yet demonstrate that the design is balanced or enjoyable.

## A five-minute walkthrough

For a first-time player, start with **Learn to Play** in the top toolbar. This guided practice match teaches placement, parallel deployment, arrival and turn-end banishment. It freezes while the player reads and restores the previous match on exit.

1. **Explain the two timing terms.** Placement means a card begins deploying. Arrival means a monster completes deployment. Spells resolve their relevant completion effects and go to the graveyard when their countdown ends.
2. **Show the pause-and-plan interaction.** Open **Match / Deck**, select Emberpact for your side and Snowline for the opponent, then start PvE. The opening turn pauses automatically. Drag two cards into separate empty slots and select **Execute & Resume**. Their timers start together. Press **Space** to pause again if needed.
3. **Explain the turn deadline.** Both sides lose all unfinished deployments to banishment at turn end. Your deployment, draw and attack cooldown timers advance during your own turn. No monsters may attack during the first turn of the match.
4. **Show an effect decision.** Hover over a card for its full text. Use **Effect Controls** for active effects. When optional triggers pause the game, select the effects to use and their targets, then confirm the order. The last activated effect resolves first. Free-timing effects use manual buttons in this simplified-response version.
5. **Show the adjustable experiment.** Open **Settings** to demonstrate draw interval, deployment speed, attack cooldown and attack windup. **Apply & Restart** creates a new match. Use **Battle Log** to inspect events or **Audio & Display → Export Log** to save a record.

## Optional prepared combo demonstration

Open **Audio & Display → Seed 42 · 53 Damage Demo**. This executes a fixed sequence through the real engine. You can pause or slow the playback, and **Exit to Previous Match** restores the previous game.

Explain the scope: the opponent is idle and the opening hand is fixed. The 53 damage includes 23 overkill damage against a 30-HP hero. It is a demonstration of sequencing, not a proven maximum or evidence of competitive balance.

## Questions for feedback

- Can a new player distinguish placement, deployment and arrival?
- Does parallel deployment create understandable sequencing decisions?
- Does tactical pause reduce pressure while preserving meaningful timing choices?
- Does turn-end banishment feel like a predictable risk?
- Which feedback is hardest to follow: card text, targeting, effect ordering or combat?

## Before the meeting

Open `Worldwalker-Simplified-Turn-Based-EN.html` in your desktop browser and try the opening pause, two-card deployment and settings restart. The file works offline. Browser audio may require an initial click; check **Audio & Display** and your system volume. Keep the prepared combo as an optional illustration rather than the entire presentation.

The Chinese prototype remains separate. This English edition uses separate local settings and saved decks; you can import an existing deck JSON if needed. User-written deck names are retained as entered.
