import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Props = { content: string };

export default function MarkdownMessage({ content }: Props) {
  return (
    <div className="markdown-message">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ ...props }) => <a {...props} target="_blank" rel="noreferrer noopener" />,
          pre: ({ ...props }) => <pre {...props} />,
          code: ({ className, children, ...props }) => (
            <code className={className} {...props}>{children}</code>
          )
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
