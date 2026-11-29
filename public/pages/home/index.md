# Teselarium

Modular and reusable knowledge for humans and AI.

Teselarium lets you remix knowledge and visualizations with little effort.
Bring your notes. Choose a visualization. Share the result with a link.
It all runs in your browser: no server, no account, no platform to subscribe to.

> Teselarium is in an early phase of its [development](https://github.com/teselarium/teselarium) and some features are not ready yet. <br>
> Your [feedback](https://github.com/teselarium/teselarium/issues) is welcome.

## How it works

- **Tiles** are your notes. These are Markdown files with frontmatter.
- **Tile Collections** are just lists of tiles in YAML format.
- **Mods** are ways to show them: a list, a bookshelf, an interactive map, flashcards. These are small JavaScript plugins. A mod can declare a tile type that define the fields a tile needs to work with it.
- **Mosaics** pair a mod with a tile collection. A simple YAML file and one link to share.

Any mod can show any tile that matches its tile type. When the field names differ, the mosaic maps one to the other.

## Try it now

Explore the demo mosaics to see different combinations of tiles and mods:

<article>

### Nobel laureates on a map

Explore where each Nobel Prize in Literature laureate comes from.

[Open the map](#/run?mosaic=./samples/mosaics/nobel_laureates_map.yaml)

</article>

<article>

### Study the Nobel laureates as flashcards

Each card shows the year of a Nobel Prize in Literature. Try to name the laureate, then flip the card to check your answer.

[Open the flashcards](#/run?mosaic=./samples/mosaics/flashcards_literature_laureates.yaml)

</article>

## Next steps

- Follow the guide: [Open, try and share a mosaic](#/guides/open_try_and_share).
- Browse every [mosaic](#/run?mod=mosaic_explorer), [mod](#/run?mod=mod_explorer) and [set of tiles](#/run?mod=collection_explorer).
- Send feedback, report a problem or explore the code on [GitHub](https://github.com/teselarium/teselarium).
