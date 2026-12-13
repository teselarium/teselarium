// The stored media addresses of a frame, replaced by the frame's `blob:`
// URLs. Inlined before the frame loader, in the same module script, so it
// must never contain a closing script tag, and its names must not clash
// with the loader's, the assertions' or the test runner's. Its functions are
// pure, and exported for Vitest; nothing in the frame imports them.

// The attributes of a rendered body that hold media addresses. The app's
// renderer writes every attribute value in double quotes.
const MEDIA_ADDRESS_ATTRIBUTES = /(\s(?:src|poster|srcset)=")([^"]*)(")/g;
const SRCSET_ATTRIBUTE_PREFIX = " srcset=";
// How the renderer escapes an attribute value, and how to read it back.
const ESCAPED_ATTRIBUTE_CHARACTERS = Object.freeze([
  ["&", "&#x26;"],
  ['"', "&#x22;"],
]);

function isPlainMediaObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// A metadata value with each string that is a delivered address replaced by
// its URL, inside lists and nested mappings too. A new value; the input is
// not changed.
export function replaceMetadataMediaAddresses(value, mediaUrls) {
  if (typeof value === "string") {
    return mediaUrls.get(value) ?? value;
  }
  if (Array.isArray(value)) {
    const items = [];
    for (const item of value) {
      items.push(replaceMetadataMediaAddresses(item, mediaUrls));
    }
    return items;
  }
  if (!isPlainMediaObject(value)) {
    return value;
  }
  const mapping = {};
  for (const [key, item] of Object.entries(value)) {
    mapping[key] = replaceMetadataMediaAddresses(item, mediaUrls);
  }
  return mapping;
}

function replaceTileMediaList(media, mediaUrls) {
  if (!Array.isArray(media)) {
    return media;
  }
  const entries = [];
  for (const entry of media) {
    const url = isPlainMediaObject(entry) ? mediaUrls.get(entry.url) : null;
    entries.push(url === undefined || url === null ? entry : { ...entry, url });
  }
  return entries;
}

// A tile with its stored addresses replaced by the frame's URLs: each
// metadata string that is a delivered address, deep, and each `url` of its
// `media`. An address the frame has no URL for stays as it is. Anything that
// is not a tile is returned as it is.
export function replaceTileMediaAddresses(tile, mediaUrls) {
  if (!isPlainMediaObject(tile)) {
    return tile;
  }
  const replaced = {
    ...tile,
    metadata: replaceMetadataMediaAddresses(tile.metadata, mediaUrls),
  };
  if ("media" in tile) {
    replaced.media = replaceTileMediaList(tile.media, mediaUrls);
  }
  return replaced;
}

// Each tile of a list with its stored addresses replaced; anything that is
// not a list is returned as it is.
export function replaceTilesMediaAddresses(tiles, mediaUrls) {
  if (!Array.isArray(tiles)) {
    return tiles;
  }
  const replacedTiles = [];
  for (const tile of tiles) {
    replacedTiles.push(replaceTileMediaAddresses(tile, mediaUrls));
  }
  return replacedTiles;
}

function unescapeMediaAttribute(value) {
  let unescaped = value;
  for (const [character, escaped] of ESCAPED_ATTRIBUTE_CHARACTERS) {
    unescaped = unescaped.replaceAll(escaped, character);
  }
  return unescaped;
}

function replaceMediaAddress(written, mediaUrls) {
  return mediaUrls.get(unescapeMediaAttribute(written)) ?? written;
}

// A `srcset` as the renderer writes it, `address descriptor, address`, with
// each candidate's address replaced.
function replaceSrcsetAddresses(srcset, mediaUrls) {
  const candidates = [];
  for (const candidate of srcset.split(", ")) {
    const spaceIndex = candidate.indexOf(" ");
    const address =
      spaceIndex === -1 ? candidate : candidate.slice(0, spaceIndex);
    const descriptor = spaceIndex === -1 ? "" : candidate.slice(spaceIndex);
    candidates.push(replaceMediaAddress(address, mediaUrls) + descriptor);
  }
  return candidates.join(", ");
}

function replaceMediaAttribute(mediaUrls, match, prefix, value, suffix) {
  const replacedValue = prefix.startsWith(SRCSET_ATTRIBUTE_PREFIX)
    ? replaceSrcsetAddresses(value, mediaUrls)
    : replaceMediaAddress(value, mediaUrls);
  return prefix + replacedValue + suffix;
}

// The HTML of a rendered body, as `tiles.renderBody` answers it, with each
// `src`, `poster` and `srcset` address that is a delivered address replaced
// by its URL. Links and text keep their addresses.
export function replaceBodyMediaAddresses(html, mediaUrls) {
  if (typeof html !== "string" || mediaUrls.size === 0) {
    return html;
  }
  return html.replace(
    MEDIA_ADDRESS_ATTRIBUTES,
    replaceMediaAttribute.bind(undefined, mediaUrls),
  );
}
