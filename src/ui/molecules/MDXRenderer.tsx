"use client";

import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";

type Props = {
  content: string;
};

const mdxComponents = {
  h1: (props: any) => (
    <h1 className="mt-8 font-display text-3xl font-bold tracking-[-0.02em] text-ink first:mt-0" {...props} />
  ),
  h2: (props: any) => (
    <h2 className="mt-8 font-display text-2xl font-semibold tracking-[-0.02em] text-ink first:mt-0" {...props} />
  ),
  h3: (props: any) => (
    <h3 className="mt-6 font-display text-xl font-semibold tracking-[-0.02em] text-ink" {...props} />
  ),
  p: (props: any) => (
    <p className="mt-4 text-base leading-relaxed text-ink first:mt-0" {...props} />
  ),
  ul: (props: any) => (
    <ul className="mt-4 space-y-2 text-base text-ink" {...props} />
  ),
  ol: (props: any) => (
    <ol className="mt-4 space-y-2 text-base text-ink" {...props} />
  ),
  li: (props: any) => (
    <li className="flex gap-2">
      <span className="shrink-0 text-redline">/</span>
      <span {...props} />
    </li>
  ),
  code: (props: any) => (
    <code className="rounded bg-slate/10 px-1.5 py-0.5 font-mono text-sm" {...props} />
  ),
  pre: (props: any) => (
    <pre className="mt-4 overflow-x-auto rounded bg-slate/5 p-4 font-mono text-sm" {...props} />
  ),
  a: (props: any) => (
    <a className="text-redline underline decoration-redline/50 hover:decoration-redline" {...props} />
  ),
  blockquote: (props: any) => (
    <blockquote className="mt-4 border-l-4 border-redline/30 pl-4 italic text-slate" {...props} />
  ),
  hr: (props: any) => (
    <hr className="my-8 border-t border-slate/20" {...props} />
  ),
};

export function MDXRenderer({ content }: Props) {
  return (
    <MDXRemote
      source={content}
      options={{
        mdxOptions: {
          remarkPlugins: [remarkGfm],
        },
      }}
      components={mdxComponents}
    />
  );
}
