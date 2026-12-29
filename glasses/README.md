# Recipe page for display glasses

This folder is one web page, made for a 600 by 600 glasses display. It shows one recipe, one step at a time, with timers.

Page: https://andrewbert.github.io/Andrew-s-Website/glasses/

The address never changes. The recipe on it is `recipe.json`. To load another recipe, change that file and nothing else.

## Load a recipe

You need write access to the GitHub repository `AndrewBert/Andrew-s-Website`.

1. Get the newest copy of the `main` branch.
2. Replace the contents of `glasses/recipe.json` with the new recipe, in the format below.
3. Run `node glasses/check.mjs`. Fix every line that starts with STOP. Read every line that starts with Look.
4. Commit only `glasses/recipe.json` and push to `main`. GitHub then puts it online by itself.
5. Check it: open `https://andrewbert.github.io/Andrew-s-Website/glasses/recipe.json?t=1` with a new number at the end each time. When the `id` is yours, the recipe is live. It usually takes one to two minutes.

With no copy of the repository, steps 1, 2 and 4 can be one call to GitHub's "create or update file contents" API for the path `glasses/recipe.json` on `main`. It needs the file's current `sha`.

## What the wearer does

Open the shortcut on the glasses. The page reads the recipe each time it opens, and every 30 seconds while it is open. So nothing needs a restart.

- On the first screen, a new recipe shows up by itself.
- In the middle of another recipe, the new one waits. It shows after the glasses' Back gesture, or after 30 minutes with no pinch and no timer.
- On a step with a timer, **Start** is already selected, and **Skip** goes on without the timer. While a timer runs, **Next** is selected, and **Reset** stops the timer and brings Start back.
- A change to the page itself (`index.html`) can take 10 minutes more. For that, use Restart in the glasses' web app menu.

## Format

`recipe.json` holds the Greek salmon as a full example. In short:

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
