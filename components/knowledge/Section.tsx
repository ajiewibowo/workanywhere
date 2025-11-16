"use client";

import { motion } from "framer-motion";
import { ReactNode } from "react";

interface SectionProps {
  id?: string;
  children: ReactNode;
  className?: string;
}

export function Section({ id, children, className = "" }: SectionProps) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className={`scroll-mt-32 md:scroll-mt-40 py-16 md:py-24 ${className}`}
    >
      <div className="mx-auto max-w-6xl px-4">{children}</div>
    </motion.section>
  );
}

export function trackCta(label: string) {
  if (typeof window !== "undefined") {
    const plausible = (window as unknown as { plausible?: (event: string, options: { props: { label: string } }) => void }).plausible;
    if (plausible) {
      plausible("KnowledgeGraph CTA", { props: { label } });
    } else {
      console.debug("CTA clicked:", label);
    }
  }
}
