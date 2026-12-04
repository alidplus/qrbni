"use client";

type Props = {
  htmlContent: string; // pre-compiled HTML from remark
};

/**
 * Renders pre-compiled HTML from blog posts.
 * Uses Tailwind classes for styling - applied via global CSS targeting .blog-content.
 */
export function MDXRenderer({ htmlContent }: Props) {
  return (
    <div 
      className="blog-content"
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  );
}
