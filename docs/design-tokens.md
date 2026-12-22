# ReadSpace – Shared Design Tokens (web and Android must match)

**Brand:** ReadSpace  
**Tagline:** Your Space for Endless Learning.

| Token | Value | Use |
|---|---|---|
| espresso (primary) | #49352A | navigation, headings, primary buttons |
| cocoa (secondary) | #8B5E3C | secondary buttons, links, interactive elements |
| caramel (accent) | #C49A6C | highlights, featured content, guest badge |
| cream (background) | #F5EBDD | page background |
| sage | #A3A17B | selected states, category indicators, planned badge |
| warm gray | #6B6258 | descriptions and secondary text |
| surface | #FFF9F2 | cards |
| border | #E4D5C4 | card borders |
| error | #9B2C2C (bg #F8E8E0) | error messages |
| success | #5C5A3D (bg #E8E6D4) | success messages |
| Headings font | Poppins (web), SansSerif (Android) | titles, book titles |
| Body font | Inter (web), system sans-serif (Android) | everything else |
| Corner radius | 14 dp/px cards, 12 buttons | |

Do not use blue or blue-based colors anywhere in the UI.

## Placeholder book covers
No copyrighted artwork is used. A cover is a coloured box with the title and author.
Colour = COVER_COLORS[hash(category) % 8] where
COVER_COLORS = #49352A, #8B5E3C, #6B4F32, #6F6E4E, #5C3D2E, #7C4A2A, #4A3B2A, #8A6240
and hash starts at 0 and, for each character c of the category, does h = (h * 31 + c) as an UNSIGNED 32-bit number.
(Web: `src/components/BookCover.jsx`.) Android must use the same formula.

## Guest and planned-feature labels
- Guest session: caramel badge "Guest Mode"; button "Exit Guest Mode"; no Logout.
- Not-yet-built features carry the sage badge "Planned feature – Phase 2".
