# Recipe page for display glasses

This folder is one web page, made for a 600 by 600 glasses display. It shows one recipe, one step at a time, with timers.

Page: https://andrewbert.github.io/Andrew-s-Website/glasses/

The address never changes. The recipe on it is `recipe.json`. To load another recipe, change that file and nothing else.

Picking the project up again? Read `NOTES.md` first: what it is, why it works this way, how to go back to the working version, and what comes next.

## Load a recipe

You need write access to the GitHub repository `AndrewBert/Andrew-s-Website`.

1. Get the newest copy of the `main` branch.
2. Replace the contents of `glasses/recipe.json` with the new recipe, in the format below. To cook a saved one again, copy it: `cp glasses/recipes/greek-salmon.json glasses/recipe.json`. Then put today's date in its `id`.
3. Run `node glasses/check.mjs`. Fix every line that starts with STOP. Read every line that starts with Look.
4. Commit only `glasses/recipe.json` and push to `main`. GitHub then puts it online by itself.
5. Check it: read `https://api.github.com/repos/AndrewBert/Andrew-s-Website/contents/glasses/recipe.json?ref=main&t=1`, with a new number at the end each time. It has the change within a second of the push. The site's own copy, `https://andrewbert.github.io/Andrew-s-Website/glasses/recipe.json?t=1`, follows about a minute later.

With no copy of the repository, steps 1, 2 and 4 can be one call to GitHub's "create or update file contents" API for the path `glasses/recipe.json` on `main`. It needs the file's current `sha`.

## Save it after cooking

The next recipe replaces `recipe.json`. So keep a copy of this one, with every change made during the cook:

1. `cp glasses/recipe.json glasses/recipes/<dish>.json`, with no date in the file name. If the dish is there already, replace it.
2. Add a line to "Cooks so far" in `NOTES.md`: the date, the real time, and what to do differently.
3. Commit and push to `main`.

`node glasses/check.mjs` prints a Look line when the recipe on the page has no saved copy. If one was missed, `git log -- glasses/recipe.json` still has every version.

## Change it during cooking (the quick path)

Someone is waiting with a hot pan. For a change of words or amounts only:

1. Keep the same `id` and `name`. Change only `glasses/recipe.json`.
2. Run `node glasses/check.mjs`. Fix only the STOP lines.
3. Commit and push to `main`, once. If the push is refused, pull with rebase and push again.
4. Say that it is on its way. Do not wait for the site to build. An open page shows the change within about a minute, or right after the wearer's next pinch.
5. Look at how the text fits after that. Push again only if something is wrong.

Do not change `index.html` during cooking unless the page is broken.

## How a change reaches the glasses

- The open page asks GitHub's API for `recipe.json` about once a minute, and after a pinch. GitHub allows 60 of these reads an hour for each internet address, so the page spreads them out.
- It also reads the site's own copy every 15 seconds. That copy waits for the site to build, which takes 45 to 80 seconds. It is the backup when the API says no.
- When you change `index.html`, first run `npm install jsdom && node test.mjs` in this folder. Then add one to `VERSION` in it and to `version.txt`. An open page then loads the new version by itself on the first screen, when no timer runs. The step is kept.

## What the wearer does

Open the shortcut on the glasses. The page reads the recipe each time it opens, and again while it is open. So nothing needs a restart.

- On the first screen, a new recipe shows up by itself.
- In the middle of another recipe, the new one waits. It shows after the glasses' Back gesture, or after 30 minutes with no pinch and no timer.
- On a step with a timer, **Start** is already selected, and **Skip** goes on without the timer. While a timer runs, **Next** is selected, and **Reset** stops the timer and brings Start back.
- A change to the page itself (`index.html`) loads by itself on the first screen.

## Format

`recipes/greek-salmon.json` is a full example. In short:

```json
{
  "id": "greek-salmon-2026-12-28",
  "name": "Greek salmon and rice",
  "source": { "name": "FODMAP Everyday", "url": "https://..." },
  "changes": "No feta, double olives.",
  "ingredients": [
    { "item": "Salmon", "amount": "417 g" }
  ],
  "steps": [
    { "title": "Cut the salmon", "amounts": "417 g salmon", "do": "Cut it crosswise into 4 equal pieces." },
    { "title": "Salmon on the rice", "amounts": "4 salmon pieces (417 g)", "do": "Turn the heat to low. Lay the fish on top. Lid on.", "minutes": 8 }
  ],
  "end": "Two meals. Eat one now."
}
```

- **id:** the dish and the date you cook it. A new `id` starts at step 1. To correct a recipe during cooking, keep the same `id` and `name`: the text changes and the step stays.
- **name:** up to 32 characters.
- **source:** the site the recipe came from, with its https address. Always give it.
- **changes:** what differs from the source. Leave it empty if nothing does. It shows on a phone, not on the glasses.
- **grams:** put grams beside every spoon and cup amount, in `ingredients` and in `amounts`: `3 tbsp (54 g) tamari`. The wearer weighs things. If the source gives only spoons, convert, and say in `changes` that the grams are converted.
- **ingredients:** every ingredient, with grams. Ten fit on one screen, and more go on the next.
- **steps:** one action each. `title` up to 24 characters, `amounts` up to 95 and four foods at most, `do` up to 120. Longer text gets smaller.
- **amounts:** every ingredient that the step uses, with its amount. Put a comma and a space between them. The page keeps each one in one piece.
- **minutes:** only on a step with a timer. A number, such as 8 or 1.5. The first pinch starts it. When it ends, the next step opens. So put what comes after the wait in the next step.
- **end:** one or two short sentences for the last screen.

## Rules

- This page is public. Put nothing personal in it: no names, no health notes, no reasons for a swap.
- Write the steps in your own words. Do not copy the source's text.
- Use Fahrenheit only.
