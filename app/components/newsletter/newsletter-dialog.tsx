"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { NewsletterSubscribeForm } from "./newsletter-subscribe-form";

export function NewsletterDialog() {
  const [open, setOpen] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!open) {
      // Redirect to homepage after dialog closes
      router.push("/");
    }
  }, [open, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="flex flex-row justify-between items-start gap-4">
            <div className="flex-1">
              <DialogTitle>💌 Get remote jobs in your inbox</DialogTitle>
              <DialogDescription className="mt-2">
                Every week. Work from anywhere.
              </DialogDescription>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="text-muted-foreground hover:text-foreground transition-colors text-xl leading-none h-6 w-6 flex items-center justify-center rounded-sm opacity-70 hover:opacity-100"
              aria-label="Close"
            >
              ✕
            </button>
          </DialogHeader>
          <div className="px-6 pb-6">
            <NewsletterSubscribeForm />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

