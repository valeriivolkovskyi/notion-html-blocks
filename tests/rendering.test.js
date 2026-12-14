import assert from "node:assert/strict";
import { test } from "node:test";
import { renderBlock, renderBlockList } from "../src/index.js";

function text(content) {
	return { type: "text", text: { content }, plain_text: content, annotations: {}, href: null };
}

function paragraph(...rich_text) {
	return { type: "paragraph", paragraph: { rich_text } };
}

test("mentions keep their label, link and formatting without interrupting the page", () => {
	const mention = {
		type: "mention",
		mention: { type: "page", page: { id: "page-id" } },
		plain_text: "A & B",
		href: "https://example.org/page",
		annotations: { bold: true },
	};
	assert.equal(
		renderBlockList([paragraph(text("Read "), mention), paragraph(text("After"))]),
		'<p class="n-paragraph">Read <b><a href="https://example.org/page">A &amp; B</a></b></p>' +
			'<p class="n-paragraph">After</p>',
	);
});

test("inline equations render as escaped text", () => {
	const equation = {
		type: "equation",
		equation: { expression: "x < y" },
		plain_text: "x < y",
		href: null,
		annotations: {},
	};
	assert.equal(renderBlock(paragraph(equation)), '<p class="n-paragraph">x &lt; y</p>');
});

test("incomplete rich text falls back to plain text and preserves annotation order", () => {
	const part = {
		type: "text",
		text: {},
		plain_text: "A & B",
		annotations: { bold: true, italic: true, underline: true, code: true, color: "red" },
	};
	assert.equal(
		renderBlock(paragraph(part)),
		'<p class="n-paragraph"><span class="nc-red"><code class="n-inline-code">' +
			"<u><i><b>A &amp; B</b></i></u></code></span></p>",
	);
});

function callout(icon) {
	return {
		type: "callout",
		callout: { icon, rich_text: [text("Note")] },
		has_children: true,
		children: [paragraph(text("Details"))],
	};
}

test("callouts keep their content with or without an emoji", () => {
	const content = 'Note<p class="n-paragraph">Details</p></div>';
	assert.equal(renderBlock(callout(null)), '<div class="n-callout">' + content);
	assert.equal(
		renderBlock(callout({ type: "emoji", emoji: "💡" })),
		'<div class="n-callout">💡' + content,
	);
});

for (const type of ["file", "external"]) {
	test(`callouts display ${type} icons before the text`, () => {
		const icon = { type, [type]: { url: "https://example.org/icon?a=1&b=2" } };
		assert.equal(
			renderBlock(callout(icon)),
			'<div class="n-callout"><img class="n-callout-icon" src="https://example.org/icon?a=1&amp;b=2" alt="">' +
				'Note<p class="n-paragraph">Details</p></div>',
		);
	});
}

test("code backticks are escaped once, without interpreting literal HTML entities", () => {
	const code = {
		type: "code",
		code: { language: "javascript", caption: [], rich_text: [text("`a & b` + '&#96;'")] },
	};
	assert.ok(renderBlock(code).includes("&#96;a &amp; b&#96; + &#039;&amp;#96;&#039;"));
});
