# Tarot collection

A multi-deck tarot reader for the Vault. Open `index.html` over http (for example GitHub Pages).

## Add a new deck

1. Create `decks/<deck-id>/` with a `deck.json` (copy `decks/tarnished/deck.json` as a template), a card back image and the card images.
2. Add `{ "id", "name", "path" }` for it to `decks/index.json`.

The deck picker lists whatever is in `decks/index.json`. Each card's `image` is a filename inside the deck folder. If an image is missing, the card shows its `symbol` instead.

## Tarnished Tarot art

Save images in `decks/tarnished/` using the filenames in `deck.json` (for example `00-the-fool.png`) plus `card-back.png`.
