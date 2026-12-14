/**
 * @typedef {import("./rendering.js").Element} Element
 */
import { createElement } from "./rendering.js";
import PARAMS from "./params.js";
import types from "./blockTypes.js";

/**
 * @param {string} blockType - The type of the block.
 * @returns {string} - The corresponding HTML tag.
 */
export const mapBlockToTag = (blockType) => {
	switch (blockType) {
		case types.paragraph:
			return "p";
		case types.heading_1:
			return "h1";
		case types.heading_2:
			return "h2";
		case types.heading_3:
			return "h3";
		case types.bulleted_list_item:
			return "li";
		case types.numbered_list_item:
			return "li";
		case types.image:
			return "img";
		case types.divider:
			return "div";
		case types.code:
			return "code";
		case types.quote:
			return "blockquote";
		default:
			return "div";
	}
};

/**
 *
 * @param {string} color
 */
function parseColor(color) {
	if (!color || color === "default") return "";

	return color.replaceAll("_", "-");
}

/**
 *
 * @param {boolean} isToggleable
 */
function parseToggleable(isToggleable) {
	return isToggleable ? ["toggleable", "toggleable-closed"] : [""];
}

/**
 * Parses classes for the given element and type.
 *
 * @param {{ color?: string, is_toggleable?: boolean }} element - The element to parse classes for.
 * @param {string} type - The type of class to parse.
 * @return {string} - The parsed classes as a string.
 */
export function parseClasses(element, type) {
	const baseClass = type;
	const color = parseColor(element.color);
	const toggleable = parseToggleable(element.is_toggleable);

	return [baseClass, color, ...toggleable]
		.filter(Boolean)
		.map((c) => `${PARAMS.classPrefix}-${c.replaceAll("_", "-")}`)
		.join(" ");
}

/**
 *
 * @param {import("./transformNotionBlocks.js").RichTextData} textData
 * @return {string | Element}
 */
export function createAnnotatedTextElement(textData) {
	const { href, annotations = {} } = textData;
	/** @type {string | Element} */
	let result =
		textData.text?.content ??
		textData.equation?.expression ??
		textData.plain_text ??
		"";

	if (href) result = createElement("a", { href }, result);
	if (annotations.bold) result = createElement("b", {}, result);
	if (annotations.italic) result = createElement("i", {}, result);
	if (annotations.strikethrough) result = createElement("s", {}, result);
	if (annotations.underline) result = createElement("u", {}, result);
	if (annotations.code) {
		result = createElement(
			"code",
			{ className: `${PARAMS.classPrefix}-inline-code` },
			result,
		);
	}

	const color = parseColor(annotations.color);
	return color ? createElement("span", { className: `nc-${color}` }, result) : result;
}
