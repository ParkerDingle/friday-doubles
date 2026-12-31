# Friday doubles

A phone web app for the Pickleball Club's Friday doubles. Scan the QR code, build your player in the closet, and it tells you which court you're on.

**Live:** https://parkerdingle.github.io/friday-doubles/

## How a Friday works

1. An officer opens check-in. Everyone scans the same code and taps their name.
2. The app makes every game. Groups of four play three games to 11, so everyone partners with everyone. A group of five plays five games and takes turns sitting.
3. Anyone on the court taps who won and what the other team scored.
4. When a court finishes, one phone shows the whole group where to go. The highest point totals move up or the lowest move down, and at least one person always moves. Court 1 is the top court. If every other court has only just started, the group gets an extra game first. It counts for ratings but not for who moves.
5. Standings update after every game, by rating and by most improved.

## Files

| File | What it does |
| --- | --- |
| `engine.js` | Courts, groups, moves and ratings. No screen code. |
| `app.js` | Buttons, lists and words |
| `people.js` | Animates the players on each screen |
| `art.js` | The characters: every hairstyle, hat, suit, pet, dance move and pattern |
| `closet.js` | The screen where people build their own player |
| `store.js` | Saves the data: this phone only, or Firebase |
| `config.js` | Turns shared scores on |
| `sample.js` | The pretend club for trying it out. Every name is made up. |

There is no build step. Open `index.html` through any web server.

## Adding clothes

Everything someone can wear is a list in `art.js`. Add new items to the end of a list. Saved looks count from the front, so changing the order would change what people are wearing.

## Turning on shared scores

Until this is done, every phone keeps its own practice copy.

1. In the [Firebase console](https://console.firebase.google.com/), create a project on the free plan and add a **Realtime Database**.
2. Paste `database.rules.json` into the database's **Rules** tab and publish.
3. In **Project settings**, add a web app and copy its config into `config.js`.
4. Commit. The site updates in about a minute.

There are no sign-ins, so anyone with the link can enter or change scores. The officer PIN only hides the officer screen. Store first names and last initials, nothing private.
