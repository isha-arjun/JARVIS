import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import MarkdownMessage from "./MarkdownMessage";

describe("MarkdownMessage", () => {
  it("renders emphasis, headings, and lists as formatted elements", () => {
    const html = renderToStaticMarkup(
      <MarkdownMessage content={"## Summary\n\n**Important**\n\n- First\n- Second"} />
    );
    expect(html).toContain("<h2>Summary</h2>");
    expect(html).toContain("<strong>Important</strong>");
    expect(html).toContain("<ul>");
    expect(html).toContain("<li>First</li>");
  });

  it("renders fenced code blocks without interpreting embedded HTML", () => {
    const html = renderToStaticMarkup(
      <MarkdownMessage content={'```js\nconst safe = "<script>";\n```'} />
    );
    expect(html).toContain("<pre>");
    expect(html).toContain("<code");
    expect(html).not.toContain("<script>");
  });

  it("renders inline code and tables", () => {
    const html = renderToStaticMarkup(
      <MarkdownMessage content={"Use `npm test`.\n\n| A | B |\n| - | - |\n| 1 | 2 |"} />
    );
    expect(html).toContain("<code>npm test</code>");
    expect(html).toContain("<table>");
  });
});
