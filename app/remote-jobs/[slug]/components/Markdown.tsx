import Markdown from "react-markdown";

export default function MarkdownWrapper({ content }: { content: string }) {
  return <Markdown>{content}</Markdown>;
}
