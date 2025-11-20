interface GuideStructuredDataProps {
  schemas: any[];
}

export default function GuideStructuredData({
  schemas,
}: GuideStructuredDataProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schemas) }}
    />
  );
}
