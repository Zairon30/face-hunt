# 🐾 Face Hunt

A browser game: upload animal photos, mark each face, then guess whose face gets swapped onto a blanked-out body.

## Run locally
Open `index.html` in a browser, or run a local server:

```bash
npx serve .
```

## Deploy
1. Push this folder to a GitHub repository.
2. On vercel.com choose **Add New → Project**, import the repository and click **Deploy**.
   No build command or framework is needed (select "Other" if asked).

## Note
The face swap color-matches the new face to the body using canvas pixel data. Opening `index.html` directly from disk can block that in some browsers (the swap still works, just without color matching), so use `npx serve .` or the Vercel deployment for the best result.
