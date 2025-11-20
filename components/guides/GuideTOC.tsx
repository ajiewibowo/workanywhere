"use client";

import { useEffect, useState, useMemo } from "react";

interface Heading {
  id: string;
  text: string;
  level: number;
}

interface GuideTOCProps {
  content: string;
}

export function GuideTOC({ content }: GuideTOCProps) {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    // Extract headings from content
    const headingRegex = /^(#{2,3})\s+(.+)$/gm;
    const matches: Heading[] = [];
    let match;

    while ((match = headingRegex.exec(content)) !== null) {
      const level = match[1].length;
      const text = match[2].trim();
      const id = text
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-");

      matches.push({ id, text, level });
    }

    setHeadings(matches);
  }, [content]);

  // Deduplicate headings by id to avoid React key warnings
  const uniqueHeadings = useMemo(
    () =>
      headings.filter((heading, index, all) => {
        return all.findIndex((h) => h.id === heading.id) === index;
      }),
    [headings]
  );

  useEffect(() => {
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      {
        rootMargin: "-100px 0px -66%",
      }
    );

    headings.forEach((heading) => {
      const element = document.getElementById(heading.id);
      if (element) {
        observer.observe(element);
      }
    });

    return () => {
      headings.forEach((heading) => {
        const element = document.getElementById(heading.id);
        if (element) {
          observer.unobserve(element);
        }
      });
    };
  }, [headings]);

  if (uniqueHeadings.length === 0) {
    return null;
  }

  return (
    <nav className="sticky top-20 hidden lg:block">
      <div className="rounded-lg border bg-card p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Table of Contents
        </h2>
        <ul className="space-y-2 text-sm">
          {uniqueHeadings.map((heading, index) => (
            <li key={`${heading.id}-${index}`}>
              <a
                href={`#${heading.id}`}
                className={`block transition-colors hover:text-foreground ${
                  activeId === heading.id
                    ? "font-medium text-foreground"
                    : "text-muted-foreground"
                } ${
                  heading.level === 3 ? "ml-4" : ""
                }`}
                onClick={(e) => {
                  e.preventDefault();
                  const element = document.getElementById(heading.id);
                  if (element) {
                    element.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                }}
              >
                {heading.text}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

