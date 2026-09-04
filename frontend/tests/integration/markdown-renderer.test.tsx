import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import MarkdownRenderer from "@/app/components/MarkdownRenderer";

describe("MarkdownRenderer", () => {
  test("renders supported text formatting", () => {
    expect.assertions(4);
    const { container } = render(<MarkdownRenderer content={"**bold** *italic* `inline`\n\n```ts\nconst value = 1;\n```"} />);
    expect(screen.getByText("bold").tagName).toBe("STRONG");
    expect(screen.getByText("italic").tagName).toBe("EM");
    expect(screen.getByText("inline").tagName).toBe("CODE");
    expect(container.querySelector("pre code")).toHaveTextContent("const value = 1;");
  });

  test("does not activate raw html, links, or images", () => {
    expect.assertions(3);
    const { container } = render(<MarkdownRenderer content={'<script>alert(1)</script>\n\n[go](https://example.com)\n\n![x](https://example.com/x.png)'} />);
    expect(container.querySelector("script,iframe,img,a")).toBeNull();
    expect(screen.queryByText(/alert/)).not.toBeInTheDocument();
    expect(screen.getByText(/go/)).toBeInTheDocument();
  });
});