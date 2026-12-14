# notion-html-blocks
`notion-html-blocks` is a zero-dependency library that renders Notion API blocks as HTML. It doesn't make requests to Notion.

### How to use

Use `renderBlockList(blocks)` for an array of blocks or `renderBlock(block)` for a single block.

#### Fetching nested blocks

[Notion returns only one level of blocks per request](https://developers.notion.com/reference/get-block-children). A toggle, table, or column can have `has_children: true` without a `children` field. If you haven't fetched the children, the renderer keeps parent text (such as a toggle title) and skips empty tables and column lists.

To include nested content, attach the fetched blocks to `block.children` as an array or as a list response (`{ results: [...] }`), as shown in `tests/data.json`.

This server-side example uses the [Notion SDK for JavaScript](https://github.com/makenotion/notion-sdk-js) to fetch every page of results at each level:

```javascript
import { Client } from '@notionhq/client';
import { renderBlockList } from 'notion-html-blocks';

const notion = new Client({ auth: process.env.NOTION_API_KEY });

async function getBlocks(blockId) {
  const blocks = [];
  let cursor;
  do {
    const page = await notion.blocks.children.list({
      block_id: blockId,
      start_cursor: cursor,
    });
    for (const block of page.results) {
      if (block.has_children) {
        block.children = await getBlocks(block.id);
      }
      blocks.push(block);
    }
    cursor = page.next_cursor;
  } while (cursor);
  return blocks;
}

const blocks = await getBlocks(process.env.NOTION_PAGE_ID);
const content = renderBlockList(blocks);
```

Example output for toggleable heading block:

```html
<div class="n-toggle-heading">
    <h1 class="n-heading-1 n-toggleable n-toggleable-closed">Toggle Heading</h1>
    <p class="n-paragraph">Hidden content</p>
</div>
```
#### Rendering a single block

```javascript
import { renderBlock } from 'notion-html-blocks';

const block = { object: 'block', type: 'divider', divider: {} };
const content = renderBlock(block);
```

#### Upgrading from 0.1.x to 0.2.0

The rendering functions are unchanged. TypeScript callers can now pass read-only block arrays, including nested `children` and `results` arrays. Check your CSS for these HTML changes:

- A paragraph with rendered child blocks now uses `div.n-paragraph-group`. The parent `p.n-paragraph` and its child blocks are siblings inside the group. Paragraphs without rendered children keep their original markup.
- Callouts support emoji, file, and external image icons. Image icons use `img.n-callout-icon`. Callouts without an icon still render their content.
- Each column in a column list has its own `div.n-column`, including empty columns. If your CSS targets paragraphs directly under `.n-column-list-2`, for example, change `.n-column-list-2 > p` to `.n-column-list-2 > .n-column > p`.

Inline mentions keep their display text, links, and formatting. Inline equations render as plain text, not typeset math. Tables skip incomplete rows and render nothing if no usable rows remain.

### Recipes

Generate static files for your static site generator:
```javascript
import { writeFile } from 'node:fs/promises';
import { renderBlockList } from 'notion-html-blocks';

const content = renderBlockList(blocks);
await writeFile('./blocks.html', content);
await writeFile('./blocks.json', JSON.stringify({ blocks: content }));
```

To insert rendered HTML into the DOM, use `DOMParser`:
```javascript
import { renderBlockList } from 'notion-html-blocks';

const parser = new DOMParser();
const html = parser.parseFromString(`<div id="my-content">${renderBlockList(blocks)}</div>`, 'text/html');
document.body.append(html.getElementById('my-content'));
```
or  `<template>` element:
```javascript
import { renderBlock } from 'notion-html-blocks';

const template = document.createElement('template');
template.innerHTML = renderBlock(block);
document.body.append(template.content);
```

### Supported types:
* heading_1
* heading_2
* heading_3
* code
* image
* bulleted_list_item
* numbered_list_item
* paragraph
* quote
* toggle
* table
* columns
* callout
* divider
