import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Props = { content: string };

export default function MarkdownMessage({ content }: Props) {
  return (
    <div className="markdown-message">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noreferrer noopener" />,
          pre: ({ node: _node, ...props }) => <pre {...props} />,
          code: ({ node: _node, className, children, ...props }) => (
            <code className={className} {...props}>{children}</code>
          )
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
