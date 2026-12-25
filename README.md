# Sourdough planner

A static page for planning a sourdough bake. Pick how much flour you have, which types, how much effort you want and when you start. You get weights, cups and glasses, water temperature and a timed schedule. Flour protein, hydration, dough temperature, cold proofing, freezing and the research behind the method are there when you open the details.

Live: https://sourdough-schedule.vercel.app

## Run it

```bash
npx serve .
```

There is no build step.

## Files

- `planner.js`: the baking maths
- `app.js`: the interface
- `index.html` and `styles.css`: the page and its styling
- `first.js`: photo captions, equipment and help for a first loaf
- `photos/`: free photos from Pexels and Unsplash, credited on the page. They stay under the [Pexels](https://www.pexels.com/license/) and [Unsplash](https://unsplash.com/license) licences.

The method follows French pain au levain as taught by INBP after Raymond Calvel. Cup weights come from King Arthur Baking. Times at other temperatures are estimates; sources are linked on the page.
