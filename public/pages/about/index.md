# About Teselarium

Modular and reusable knowledge for humans and AI.

Teselarium lets you remix knowledge and visualizations with little effort: keep your notes as plain files, choose a way to show them, and share the result with a link.

## Why

Many people ask AI assistants to read web pages and turn them into small apps. The knowledge then stays locked inside each app, with a single way of viewing it, and the same sources get parsed and rebuilt again and again.

Teselarium keeps knowledge and visualizations apart, so each can be shared and reused on its own. Reusing them instead of rebuilding them means fewer redundant AI-generated apps, and a more sustainable use of AI.

## Made with AI in mind

- **Knowledge** lives in Markdown files with frontmatter (called tiles in Teselarium), which humans and AI can easily read, write and reformat.
- **Visualizations** are mods: small JavaScript plugins built on a simple API. A human or an AI can write a new one for a new use, and a mod can ship its own tests, so the result can be checked.
- **Any mod fits any tile** that has the fields it needs, whatever else the tile holds. When the field names differ, a simple mapping in the mosaic bridges them. AI can help write these mappings, thanks to the tile type definitions.
- **A mosaic** pairs a set of tiles with a mod in one small file that opens from a link. Mosaics are YAML files, which humans and AI can easily read and write.

## Simple and safe to run

- Teselarium is a set of static files: no server, no account and no platform to subscribe to. It is easy to run and test anywhere.
- Mods from other sites are untrusted by default. Each one runs in a sandbox, with no access to the app, and can reach other sites only with your permission.

## Status

Teselarium is in early development (0.x) and is licensed under the LGPL (version 3.0 or later). Your [feedback](https://github.com/teselarium/teselarium/issues) is welcome.

---

Check Teselarium on [GitHub](https://github.com/teselarium/teselarium) <img src="../../icons/github.svg" alt="" data-tes-tint>
