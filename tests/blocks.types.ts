import { renderBlock, renderBlockList } from "../dist/index.js";

interface Divider {
	type: "divider";
	divider: {};
}

interface ChildResponse {
	results: Divider[];
	has_more: boolean;
}

const divider: Divider = { type: "divider", divider: {} };
const children: ChildResponse = { results: [divider], has_more: false };

renderBlock(divider);
renderBlockList([divider]);
renderBlock({ type: "toggle", toggle: { rich_text: [] }, children });
renderBlock({ type: "column", children: [divider] });

const column = { type: "column", children: [divider] } as const;
const response = { results: [column], has_more: false } as const;
renderBlock(column);
renderBlock({ type: "column_list", children: response });
renderBlockList([column, divider] as const);

// @ts-expect-error Children must be blocks or a list response, not an ID.
renderBlock({ type: "column", children: "child-id" });
