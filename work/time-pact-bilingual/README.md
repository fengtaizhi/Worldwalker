# Worldwalker / 行走异度 — bilingual simplified turn-based edition

Open the single HTML file offline. Settings → Language switches between English and Simplified Chinese, remembering your choice when browser storage is available. The active match, tactical plan, tutorial, card statistics and pending choices survive the switch. Settings edits are preserved without applying them or restarting the match. Custom deck names and historical log entries remain as originally written.

The language views share saved settings and decks. The shell embeds both localized views, art and scripts; it does not fetch anything from the network. build.py builds from the maintained Chinese and English source folders. locale-bridge.js restores the same object graph using the destination runtime prototypes. This is the simplified-response turn-based edition only.
