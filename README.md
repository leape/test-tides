# test-tides

Throwaway device test for [Tides](https://github.com/leape/tides). Static pages, no build step, no real data.

Checks on real phones (browser and installed PWA):

- **Speech:** Web Speech API available? Does it actually return results in the installed iOS PWA? On-device option?
- **Share:** Which AI apps appear in the share sheet? Does the text arrive completely (short, 5,000 and 30,000 characters)?
- **Clipboard:** Does copying work?
- **Storage:** Do Safari and the installed PWA share IndexedDB, or are they separate? Is persistent storage granted?

The pages use the same Content Security Policy that Tides plans to use (`connect-src 'self'`). Nothing is sent anywhere.

Results go into `docs/device-tests.md` in the Tides repo. This repo can be deleted afterwards.

## Run

Hosted on GitHub Pages: `https://leape.github.io/test-tides/`

Locally: any static server, e.g. `npx serve .` (speech, share and clipboard need HTTPS on the phone).

## License

[MIT](LICENSE)
