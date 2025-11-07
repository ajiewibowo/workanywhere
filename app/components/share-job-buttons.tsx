"use client";

import { Linkedin, Twitter, Mail, Link2 } from "lucide-react";
import { Button } from "./ui/button";
import { toast } from "sonner";
import { Tooltip } from "./ui/tooltip";

type ShareJobButtonsProps = {
  url: string;
  title: string;
};

export function ShareJobButtons({ url, title }: ShareJobButtonsProps) {
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const shareLinks = {
    linkedin: `https://www.linkedin.com/shareArticle?mini=true&url=${encodedUrl}&title=${encodedTitle}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    mail: `mailto:?subject=${encodedTitle}&body=${encodedUrl}`,
  };

  function handleLinkedIn() {
    window.open(shareLinks.linkedin, "_blank", "noopener,noreferrer");
  }

  function handleTwitter() {
    window.open(shareLinks.twitter, "_blank", "noopener,noreferrer");
  }

  function handleMail() {
    window.location.href = shareLinks.mail;
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    } catch (err) {
      toast.error("Failed to copy link");
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Tooltip content="Share on LinkedIn">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="cursor-pointer"
          aria-label="Share on LinkedIn"
          onClick={handleLinkedIn}
        >
          <Linkedin className="w-4 h-4" />
        </Button>
      </Tooltip>

      <Tooltip content="Share on X (Twitter)">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="cursor-pointer"
          aria-label="Share on X"
          onClick={handleTwitter}
        >
          <Twitter className="w-4 h-4" />
        </Button>
      </Tooltip>

      <Tooltip content="Share via email">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="cursor-pointer"
          aria-label="Share via email"
          onClick={handleMail}
        >
          <Mail className="w-4 h-4" />
        </Button>
      </Tooltip>

      <Tooltip content="Copy job URL">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="cursor-pointer"
          aria-label="Copy job URL"
          onClick={handleCopy}
        >
          <Link2 className="w-4 h-4" />
        </Button>
      </Tooltip>
    </div>
  );
}

