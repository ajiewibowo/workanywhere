// app/sandbox/programmatic/embeddings/run/page.tsx
import { generateEmbeddings } from "@/lib/sandbox/programmatic/embeddings/generate";

export default async function RunEmbeddings() {
  await generateEmbeddings();

  return (
    <pre style={{ padding: 20 }}>
      Embeddings generated! Check vectors.json.
    </pre>
  );
}
