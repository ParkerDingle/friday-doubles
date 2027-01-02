# Friday doubles

A phone web app for the Pickleball Club's Friday doubles. Scan the QR code, build your player in the closet, and it tells you which court you're on.

**Live:** https://parkerdingle.github.io/friday-doubles/

## How a Friday works

1. An officer opens check-in. Everyone scans the same code and taps their name.
2. The app makes every game. Groups of four play three games to 11, so everyone partners with everyone. A group of five plays five games and takes turns sitting.
3. Anyone on the court taps who won and what the other team scored.
4. When a court finishes, one phone shows the whole group where to go. Whoever scored the most moves up a court, whoever scored the least moves down one, and everyone else stays. Court 1 is the top court, so nobody moves up from it, and nobody moves down from the bottom one. A court starts again once the people from the courts next to it arrive. If one of those still has two or more games to go, the group plays an extra game while it waits. That counts for ratings but not for who moves.
5. Standings update after every game, by rating and by most improved.
6. Near the end, an officer taps **Last round**. Courts finish their games and nobody gets sent to a new one. Then **End the night** locks the scores.

**Moving people by hand:** in Officers, **Move people** shows every court. Hold someone and drag them onto another person to swap, or onto a court with room to send them there. Nothing changes for anyone until it's saved, and finished games still count.

**Big screen:** open https://parkerdingle.github.io/friday-doubles/#screen on a laptop or tablet by the courts. It shows who's on every court, who's next and the code to scan.

**Court signs:** print `court-signs.pdf` and tape one up at each court, in order.

## Files

| File | What it does |
| --- | --- |
| `engine.js` | Courts, groups, moves and ratings. No screen code. |
| `app.js` | Buttons, lists and words |
| `people.js` | Animates the players on each screen |
| `art.js` | The characters: every hairstyle, hat, suit, pet, dance move and pattern |
| `closet.js` | The screen where people build their own player |
| `drag.js` | Picking someone up and dropping them, by touch or mouse |
| `store.js` | Saves the data: this phone only, or Firebase |
| `config.js` | The address of the shared scores |
| `sample.js` | The pretend club for trying it out. Every name is made up. |

There is no build step. Open `index.html` through any web server.

## Adding clothes

Everything someone can wear is a list in `art.js`. Add new items to the end of a list. Saved looks count from the front, so changing the order would change what people are wearing.

## Shared scores

Scores live in a Firebase Realtime Database on the free plan, so every phone sees the same thing. `config.js` holds the database's address and `database.rules.json` holds its rules. The rules in the Firebase console are the ones that count, so if you change that file, paste it into the console's **Rules** tab too.

There are no sign-ins, so anyone with the link can add a name or enter a score. The rules stop the worst of it:

- Nobody can delete or rename a player, or delete a score that was sent. Fixing a score adds a correction.
- Once a night is ended, it can't be changed or deleted.
- Only the pretend club can be cleared from the site.

To remove a real person or a joke name, delete it under `friday/players` in the Firebase console. The officer PIN only hides the officer screen. Store first names and last initials, nothing private.

To try things out without touching the real club, open **Officers**, then **Testing**, and load the pretend club. Clear it from the same place when you're done.
