# Run the tests with an installed browser

Playwright downloads its own Chromium with `bunx playwright install chromium`. On systems where that does not start, such
as NixOS, point to an installed Chrome or Chromium:

```sh
export CHROMIUM_PATH="$(command -v google-chrome-stable)"
bun run verify
```

`E2E_PORT` changes the port of the test server from 4173.
