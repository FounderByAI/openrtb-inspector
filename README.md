# OpenRTB Inspector

A browser workbench for checking OpenRTB bid requests and responses, troubleshooting auction mismatches, and comparing JSON.

**[Open the live demo](https://founderbyai.github.io/openrtb-inspector/)** · [Download for offline use](https://github.com/FounderByAI/openrtb-inspector/archive/refs/heads/main.zip)

[![OpenRTB Inspector showing a sample bid below the floor](docs/preview.png)](https://founderbyai.github.io/openrtb-inspector/)

## Try it in a minute

The first example has a $1.50 CPM floor and a $1.20 bid. Expand **Bid below floor** and jump to the field. Change the price to `1.8` and run the inspection again with **Ctrl+Enter** or **⌘+Enter**. The price error clears. The missing advertiser domain remains a warning because requirements vary by exchange.

- **Inspect** a request, a response, or a pair. Paste JSON, drop a file, or choose **Load example**. Use **Clear** to start with an empty workspace and automatic HTTP handling.
- **Check timing** by entering the observed round-trip time in milliseconds. The inspector compares it to `tmax`. It never calls a bidder.
- **Check a no-bid** with HTTP 204 and an empty response, or an explicit response containing `nbr`.
- **Compare JSON** to see fields added, removed, changed or retyped. Object key order is ignored. Array positions matter. Missing fields are distinct from `null`. Formatting and comparison preserve large integer literals.
- **Export report** downloads a JSON file for the active mode. Comparison reports include the changed values. Review exported files before sharing.

## Scope

The built-in rules cover a practical subset of the [OpenRTB 2.5 and 2.6 specifications](https://github.com/InteractiveAdvertisingBureau/openrtb2.x). They check common fields and types, auction and impression IDs, multiple bids and seats, basic banner/video/audio/native shapes, fixed banner dimensions, deals, currency constraints, bid floors and selected advertiser restrictions. Monetary checks use JavaScript numbers. If currencies differ the inspector flags the comparison for review.

Exchange-specific extensions, full creative validation, ad quality, billing and auction outcomes require additional context. Passing these checks does not certify conformance or guarantee a bid will win.

Each document can contain up to 1 MiB, 40,000 values and 80 levels of nesting. Property names are limited to 512 characters. Large inputs use a plain text editor. Results show and export the first 500 findings along with the total count.

## Privacy and offline use

The application uses no analytics, remote fonts, third-party scripts or browser storage. Inputs are processed in this tab. The network policy blocks outgoing app connections. GitHub Pages serves the static files when you visit the demo. For an offline session, extract the ZIP and open `index.html` in a modern browser. No installation or build is required.

All examples and the screenshot use synthetic data. Please use invented payloads in public issues too.

## Development

Edit the static files directly. The JSON reader lives in `json.js`, the checks in `inspect.js`, and the sample documents in `examples.js`. Run the tests with Node.js 22 or later.

```sh
node --test test/inspector.test.cjs
```

[MIT License](LICENSE)

Built by [Evgeny](https://github.com/FounderByAI) · [X](https://x.com/FounderByAI) · [Telegram](https://t.me/FounderByAI)
