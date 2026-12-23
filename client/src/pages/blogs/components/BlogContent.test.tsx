import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import BlogContent, { youtubeId } from "./BlogContent";
import { blogs } from "@/data/blogs";
import { BLOG_SEO, blogFaq } from "@/seo/blogSeo";

const show = (content: string) =>
  render(
    <MemoryRouter>
      <BlogContent content={content} title="Post" />
    </MemoryRouter>,
  ).container;

describe("BlogContent", () => {
  afterEach(cleanup);

  it("shows the cheese making post with its images, video, tables and headings", () => {
    const post = blogs.find((b) => b.id === BLOG_SEO[0].slug)!;
    const page = show(post.content);
    expect(page.querySelectorAll("h1")).toHaveLength(0);
    expect(page.querySelectorAll("h2")).toHaveLength(12);
    expect(page.querySelectorAll("img")).toHaveLength(6);
    expect(page.querySelectorAll("table")).toHaveLength(3);
    expect(page.querySelector("iframe")!.src).toBe("https://www.youtube-nocookie.com/embed/Wzjlaos2c0w");
    expect(page.textContent).not.toMatch(/\*\*|drive\.google|\| :-/);
    expect(blogFaq(post.content)).toHaveLength(8);
  });

  it("opens our own links in the site and others in a new tab", () => {
    const [own, other] = show("[a](https://www.lepondicheese.com/process) [b](https://example.com/)").querySelectorAll("a");
    expect(own.getAttribute("href")).toBe("/process");
    expect(own.target).toBe("");
    expect(other.target).toBe("_blank");
  });

  it("recognises YouTube links only", () => {
    expect(youtubeId("https://youtu.be/Wzjlaos2c0w")).toBe("Wzjlaos2c0w");
    expect(youtubeId("https://www.youtube.com/watch?t=3&v=Wzjlaos2c0w")).toBe("Wzjlaos2c0w");
    expect(youtubeId("https://example.com/watch?v=Wzjlaos2c0w")).toBe("");
  });
});
