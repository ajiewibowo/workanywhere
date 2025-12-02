import { getRoleJsonLd, RoleJsonLdInput } from "@/lib/programmatic/seo/get-role-jsonld";

type Props = {
  input: RoleJsonLdInput;
};

export function RoleJsonLd({ input }: Props) {
  const jsonLd = getRoleJsonLd(input);

  return (
    <script
      type="application/ld+json"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
