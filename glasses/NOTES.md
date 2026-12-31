# Project notes

Read this first if you are picking the project up again. `README.md` says how to load a recipe. This file says what the project is, why it works the way it does, how to go back, and what comes next.

## What it is

One recipe step at a time on Meta Ray-Ban Display glasses, so the cook's hands and eyes stay on the food. It is a plain web page on GitHub Pages. The glasses open it from a shortcut to this address:

https://andrewbert.github.io/Andrew-s-Website/glasses/

**Keep that address.** If it changes, the shortcut on the glasses stops working.

Status, December 31, 2026: it works. It has been used for one full dinner, start to finish.

## What is in this folder

| File | What it is |
| --- | --- |
| `index.html` | The whole page: look, buttons, timers, reading the recipe |
| `recipe.json` | The recipe on the glasses right now |
| `recipes/` | One file for each cooked recipe. Copy one over `recipe.json` to cook it again |
| `version.txt` | The page's version number. It matches `VERSION` in `index.html` |
| `check.mjs` | Checks a recipe file |
| `test.mjs` | Works the page with key presses, for every saved recipe |
| `README.md` | How to load, change and save a recipe |

Nothing here needs a build step, an account or a key. The only thing to install is `jsdom`, and only for `test.mjs`.

## Go back to the working version

| Commit | What it holds |
| --- | --- |
| `33861d1` | Version 3 of the page, with both recipes saved. **Go back to this one** |
| `b06ff4a` | The page and the recipe used for most of the first full cook, on Dec 29. Reset and Skip went online near the end of it |

These commits are on `main`, so they stay in its history. Never rewrite that history. No tag marks them yet.

To put version 3 of the page back:

1. `git checkout 33861d1 -- glasses/index.html`, from the top folder of the repository
2. Set `VERSION` in `index.html` and the number in `version.txt` to one more than the number that is online now. An open page only moves to a higher number.
3. Run the key-press test (`npm install jsdom && node test.mjs` in this folder). Then commit and push to `main`.

This leaves the recipe alone. To put a recipe back, see "Load a recipe" in `README.md`.

## Why it works this way

**The controls**
- One step on the screen at a time. Nothing scrolls. An earlier cooking page with scrolling did not work hands-free.
- The next action is always already selected: Next, or Start on a timer step. So one pinch does it. Back is one move and one pinch. The first version needed more moves, and that was too much while cooking.
- The buttons are made once and never rebuilt. When a page rebuilds them, the glasses lose the selection.
- The glasses' Back gesture goes to the first screen from any step, and once more leaves the page. So only opening the recipe adds to the browser history.
- When a timer ends, the next step opens by itself.
- Reset and Skip are there because a timer was started by accident and could not be stopped.
- The timer speaks when it ends, even if the cook has already left that step. This was looked at and kept on purpose.

**The recipe**
- Every step names each ingredient it uses, with the amount. The cook should not have to go back to the list.
- Grams stand beside every spoon and cup amount. Weighing is easier than measuring.
- If the ingredient in the kitchen differs from the one in the source, change every step that uses it. In the first cook, regular tamari replaced low-sodium tamari. The sauce was corrected and the meat step was missed.
- On a timer step, keep the title and the amounts to one line each, about 30 characters. The clock needs the room.
- The recipe is a separate file, so a new one needs no change to the page.

**The screen**
- 600 by 600. Black shows as clear, so the background is black and the text is large and light.
- The glasses show single steps. A tablet beside the stove is better for an overview of the whole cook. That overview page is not in this folder.

**Speed**
- A change to the recipe should arrive while the pan is hot. GitHub Pages takes 45 to 80 seconds to build, so the page also reads the file from GitHub's API. In a browser, a change showed 6 seconds after the push with a pinch, and 37 seconds without. This was not timed on the glasses.
- Push once. A second push cancels the build that is running.
- Tried and dropped: `raw.githubusercontent.com`, which repeats an old copy for 5 minutes.

## Known limits

- The page barely loads on the glasses during a voice call with an assistant. Open it before the call.
- The glasses' own menu (middle finger tap) has a Restart that loads the page again. The page's own Restart button goes to step 1. The two names are easy to mix up.
- `test.mjs` can't see how text fits. Look at each new recipe in a 600 by 600 window, or in the preview on a phone.
- Not checked on the glasses: the faster updates, and whether the timer speaks while the display sleeps.

## What to build next

1. **Load by itself.** Starting a cook, from any chat, puts that recipe on the page with no extra ask. The page side is done: it picks up a new `recipe.json`. What is missing is the part that writes the file when a cook starts.
2. **The assistant's words on the glasses** during a cook. This needs private storage, because this repository and page are public.
3. **A better name.** Not chosen yet. The page calls itself "Cook" for now.

## Cooks so far

| Date | Recipe | Time | For next time |
| --- | --- | --- | --- |
| Dec 28, 2026 | `recipes/greek-salmon.json` | about 1 hour, with rice already cooked | Check the thickest piece of fish early. One needed 2 to 3 minutes more |
| Dec 29, 2026 | `recipes/egg-roll-bowls.json` | about 1 hour 5 minutes | Tasted a little flat: 1 tsp (6 g) more tamari and a pinch of salt at the end helped. A wok would give more room |

The salmon was cooked before this page was used for a full dinner. The egg roll bowls were the first full cook with it.
