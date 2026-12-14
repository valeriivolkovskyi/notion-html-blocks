import assert from "node:assert/strict";
import { test } from "node:test";
import { renderBlock, renderBlockList } from "../src/index.js";

function richText(content) {
	return [{ type: "text", text: { content }, href: null, annotations: {} }];
}

function textBlock(type, content, children) {
	return {
		type,
		[type]: { rich_text: richText(content) },
		has_children: children !== undefined,
		children,
	};
}

const toggle = { ...textBlock("toggle", "Test"), has_children: true };
const paragraph = textBlock("paragraph", "Inside");
const table = { type: "table", table: { table_width: 1 }, has_children: true };
const row = { type: "table_row", table_row: { cells: [richText("Cell")] } };
const columnList = { type: "column_list", has_children: true };
const column = { type: "column", has_children: true };

function checkBoth(block, expected) {
	assert.equal(renderBlock(block), expected);
	assert.equal(renderBlockList([block]), expected);
}

test("a toggle keeps its title when children have not been fetched", () => {
	checkBoth(toggle, '<div class="n-toggle">Test</div>');
});

test("missing descendants do not hide the parent text or following blocks", () => {
	const heading = { ...textBlock("heading_1", "Title"), has_children: true };
	const item = { ...textBlock("bulleted_list_item", "Item"), has_children: true };
	assert.equal(
		renderBlockList([heading, item, paragraph]),
		'<div class="n-toggle-heading"><h1 class="n-heading-1">Title</h1></div>' +
			'<ul class="n-bulleted_list_item"><li class="n-bulleted-list-item">Item</li></ul>' +
			'<p class="n-paragraph">Inside</p>',
	);
});

for (const block of [table, columnList, column]) {
	test(`${block.type} without children renders nothing`, () => {
		checkBoth(block, "");
		checkBoth({ ...block, children: { results: [] } }, "");
		checkBoth({ ...block, children: [] }, "");
	});
}

for (const [format, wrap] of [
	["list response", (results) => ({ results })],
	["array", (results) => results],
]) {
	test(`toggle with empty and populated children: ${format}`, () => {
		checkBoth({ ...toggle, children: wrap([]) }, '<div class="n-toggle">Test</div>');
		checkBoth(
			{ ...toggle, children: wrap([paragraph]) },
			'<div class="n-toggle">Test<p class="n-paragraph">Inside</p></div>',
		);
	});

	test(`table with rows: ${format}`, () => {
		checkBoth({ ...table, children: wrap([row]) }, "<table><tr><td>Cell</td></tr></table>");
	});

	test(`partial table rows do not hide valid rows or following blocks: ${format}`, () => {
		const partial = { object: "block", id: "partial" };
		const incomplete = { type: "table_row", table_row: {} };
		checkBoth({ ...table, children: wrap([partial, incomplete]) }, "");
		const mixed = { ...table, children: wrap([partial, row, incomplete]) };
		assert.equal(
			renderBlockList([mixed, paragraph]),
			'<table><tr><td>Cell</td></tr></table><p class="n-paragraph">Inside</p>',
		);
	});

	test(`nested paragraph content renders alongside the parent: ${format}`, () => {
		const outer = textBlock("paragraph", "Outside", wrap([paragraph]));
		checkBoth(
			outer,
			'<div class="n-paragraph-group"><p class="n-paragraph">Outside</p>' +
				'<p class="n-paragraph">Inside</p></div>',
		);
	});

	test(`paragraphs without renderable children need no wrapper: ${format}`, () => {
		checkBoth(
			textBlock("paragraph", "Outside", wrap([table, { type: "unsupported" }])),
			'<p class="n-paragraph">Outside</p>',
		);
	});

	test(`nested columns: ${format}`, () => {
		const first = { ...column, children: wrap([paragraph, paragraph]) };
		const empty = { ...column, children: wrap([]) };
		const last = { ...column, children: wrap([textBlock("paragraph", "Last")]) };
		checkBoth(
			{ ...columnList, children: wrap([first, empty, last]) },
			'<div class="n-column-list-3">' +
				'<div class="n-column"><p class="n-paragraph">Inside</p><p class="n-paragraph">Inside</p></div>' +
				'<div class="n-column"></div>' +
				'<div class="n-column"><p class="n-paragraph">Last</p></div></div>',
		);
	});
}

test("attached children render even without the Notion has_children flag", () => {
	checkBoth(
		{ type: "toggle", toggle: toggle.toggle, children: [paragraph] },
		'<div class="n-toggle">Test<p class="n-paragraph">Inside</p></div>',
	);
});

test("mixed child formats preserve nested list grouping and order", () => {
	const items = [
		textBlock("numbered_list_item", "First"),
		textBlock("numbered_list_item", "Second"),
	];
	const parent = textBlock("bulleted_list_item", "Parent", { results: items });
	checkBoth(
		{ ...toggle, children: [parent] },
		'<div class="n-toggle">Test<ul class="n-bulleted_list_item"><li class="n-bulleted-list-item">Parent' +
			'<ol class="n-numbered_list_item"><li class="n-numbered-list-item">First</li>' +
			'<li class="n-numbered-list-item">Second</li></ol></li></ul></div>',
	);
});
