/** Keep the app title template and per-page metadata in the router's head stack. */
export function routeHead(page: {
  title: string;
  description?: string;
  robots?: { index: boolean; follow: boolean };
}) {
  const robots = page.robots;
  return {
    meta: [
      { title: `${page.title} | SCRIPE` },
      ...(page.description ? [{ name: "description", content: page.description }] : []),
      ...(robots
        ? [
            {
              name: "robots",
              content: [
                robots.index ? "index" : "noindex",
                robots.follow ? "follow" : "nofollow",
              ].join(", "),
            },
          ]
        : []),
    ],
  };
}
