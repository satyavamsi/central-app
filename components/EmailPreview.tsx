"use client";

import { company } from "@/lib/company";

type Props = {
  subject: string;
  body: string;
};

const { branding, name, contact, tagline } = company;

export default function EmailPreview({ subject, body }: Props) {
  return (
    <div
      className="rounded-lg overflow-hidden border shadow-sm text-sm"
      style={{ fontFamily: "Inter, sans-serif", maxWidth: 560 }}
    >
      {/* Header */}
      <div
        className="px-8 py-6 flex flex-col items-center gap-2"
        style={{ backgroundColor: branding.primary_color }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={branding.logo_wordmark_url}
          alt={name}
          width={200}
          height={67}
          className="object-contain"
        />
      </div>

      {/* Body */}
      <div
        className="px-8 py-7"
        style={{ backgroundColor: branding.secondary_color }}
      >
        {subject ? (
          <h1
            className="text-xl font-semibold mb-4 leading-snug"
            style={{
              fontFamily: "'Source Serif Pro', serif",
              color: branding.primary_color,
            }}
          >
            {subject}
          </h1>
        ) : (
          <h1
            className="text-xl mb-4 leading-snug"
            style={{
              fontFamily: "'Source Serif Pro', serif",
              color: "#bca99a",
            }}
          >
            Your subject line
          </h1>
        )}

        {body ? (
          <p className="leading-relaxed whitespace-pre-wrap text-gray-800">
            {body}
          </p>
        ) : (
          <p className="leading-relaxed text-gray-400 italic">
            Your message will appear here…
          </p>
        )}
      </div>

      {/* Footer */}
      <div
        className="px-8 py-5 text-xs text-center"
        style={{
          backgroundColor: branding.accent_color,
          color: branding.secondary_color,
          opacity: 0.9,
        }}
      >
        <p className="font-medium mb-1">{name}</p>
        <p style={{ opacity: 0.8 }}>
          {contact.address.street}, {contact.address.city} ·{" "}
          {contact.email}
        </p>
        <p className="mt-2" style={{ opacity: 0.6 }}>
          {tagline}
        </p>
      </div>
    </div>
  );
}
