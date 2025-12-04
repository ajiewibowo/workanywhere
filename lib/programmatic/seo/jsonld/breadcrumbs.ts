export function buildBreadcrumbs(role: string) {
  return {
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://www.workanywhere.pro/"
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Remote Jobs",
        item: "https://www.workanywhere.pro/remote-jobs"
      },
      {
        "@type": "ListItem",
        position: 3,
        name: `${role}`,
        item: `https://www.workanywhere.pro/remote-jobs/${role.toLowerCase().replace(/ /g, "-")}`
      }
    ]
  };
}
