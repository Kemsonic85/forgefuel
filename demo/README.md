# ForgeFuel browser demo

[Open ForgeFuel on GitHub Pages](https://kemsonic85.github.io/forgefuel/)

This branch builds a standalone demo under dist-demo. It uses sql.js in the browser and stores a SQLite snapshot in IndexedDB. No Express service or shared account is required. Use fictional data. Browser storage is local to the origin and profile, can be deleted by the browser and is accessible to scripts on the same origin. Use one tab at a time. JSON export is available in Settings.

Use Node 24 from the repository root.

```sh
npm install --no-save sql.js@1.13.0 idb-keyval@6.2.2 playwright@1.56.1
node demo/build.mjs
npx playwright install chromium
node demo/test.mjs
```

Only publish dist-demo. For GitHub Pages choose GitHub Actions as the source, then push to demo. The build copies server modules to a temporary directory, replaces the HTTP and SQLite interfaces and bundles the existing React UI. The original npm start and npm run dev commands still run the server version.
