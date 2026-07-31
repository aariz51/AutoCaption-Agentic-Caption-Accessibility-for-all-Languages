"use client";

import { useState, useMemo } from "react";
import {
  SUPPORTED_LANGUAGES,
  REGION_LABELS,
  getPopularLanguages,
  type SupportedLanguage,
} from "@/lib/caption-engine";

interface LanguageSelectorProps {
  selectedLanguage: string;
  onSelect: (languageId: string) => void;
  disabled?: boolean;
}

export function LanguageSelector({
  selectedLanguage,
  onSelect,
  disabled,
}: LanguageSelectorProps) {
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);

  const popularLanguages = useMemo(() => getPopularLanguages(), []);

  const filteredLanguages = useMemo(() => {
    if (!search.trim()) return SUPPORTED_LANGUAGES;
    const q = search.toLowerCase();
    return SUPPORTED_LANGUAGES.filter(
      (lang) =>
        lang.name.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.id.toLowerCase().includes(q)
    );
  }, [search]);

  const groupedLanguages = useMemo(() => {
    const grouped: Record<string, SupportedLanguage[]> = {};
    for (const lang of filteredLanguages) {
      if (lang.popular && !search) continue; // Skip popular from grouped when not searching
      if (!grouped[lang.region]) grouped[lang.region] = [];
      grouped[lang.region].push(lang);
    }
    return grouped;
  }, [filteredLanguages, search]);

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Search bar */}
      <div className="relative">
        <svg
          className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--ink-400)]"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
          />
        </svg>
        <input
          type="text"
          placeholder="Search languages..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setShowAll(true);
          }}
          disabled={disabled}
          className="h-11 w-full rounded-xl border border-[var(--ink-200)] bg-[rgb(248,250,251)] pl-10 pr-4 text-[14px] text-[var(--ink-800)] outline-none transition-all placeholder:text-[var(--ink-300)] focus:border-[var(--ink-400)] focus:ring-2 focus:ring-[var(--ink-100)]"
        />
      </div>

      {/* Popular Languages */}
      {!search && (
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-medium uppercase tracking-wider text-[var(--ink-400)]">
            Popular
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {popularLanguages.map((lang) => (
              <LanguageCard
                key={lang.id}
                language={lang}
                isSelected={selectedLanguage === lang.id}
                onSelect={onSelect}
                disabled={disabled}
              />
            ))}
          </div>
        </div>
      )}

      {/* Show All Toggle */}
      {!search && !showAll && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--ink-200)] bg-[rgb(248,250,251)] py-2.5 text-[13px] font-medium text-[var(--ink-600)] transition-all hover:bg-[var(--ink-75)]"
        >
          <span>Show all {SUPPORTED_LANGUAGES.length} languages</span>
          <svg
            className="size-4"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m19.5 8.25-7.5 7.5-7.5-7.5"
            />
          </svg>
        </button>
      )}

      {/* All Languages by Region */}
      {(showAll || search) && (
        <div className="flex flex-col gap-4">
          {Object.entries(groupedLanguages).map(([region, langs]) => (
            <div key={region} className="flex flex-col gap-2">
              <span className="text-[12px] font-medium uppercase tracking-wider text-[var(--ink-400)]">
                {REGION_LABELS[region] || region}
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {langs.map((lang) => (
                  <LanguageCard
                    key={lang.id}
                    language={lang}
                    isSelected={selectedLanguage === lang.id}
                    onSelect={onSelect}
                    disabled={disabled}
                  />
                ))}
              </div>
            </div>
          ))}
          {filteredLanguages.length === 0 && (
            <p className="py-4 text-center text-[14px] text-[var(--ink-400)]">
              No languages found for &ldquo;{search}&rdquo;
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function LanguageCard({
  language,
  isSelected,
  onSelect,
  disabled,
}: {
  language: SupportedLanguage;
  isSelected: boolean;
  onSelect: (id: string) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(language.id)}
      disabled={disabled}
      className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all ${
        isSelected
          ? "border-[var(--ink-600)] bg-[var(--ink-800)] text-white shadow-md"
          : "border-[var(--ink-200)] bg-white text-[var(--ink-800)] hover:border-[var(--ink-400)] hover:bg-[var(--ink-75)]"
      } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
    >
      {/* Neutral typographic badge — languages are not tied to a country,
          so we show a script-representative monogram instead of a flag. */}
      <span
        aria-hidden
        className={`flex size-7 shrink-0 items-center justify-center rounded-md text-[13px] font-semibold leading-none ${
          isSelected
            ? "bg-white/15 text-white"
            : "bg-[var(--ink-75)] text-[var(--ink-500)]"
        }`}
      >
        {(language.nativeName || language.name).trim().charAt(0).toUpperCase()}
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-[13px] font-medium">{language.name}</span>
        {language.nativeName !== language.name && (
          <span
            className={`truncate text-[11px] ${isSelected ? "text-white/70" : "text-[var(--ink-400)]"}`}
          >
            {language.nativeName}
          </span>
        )}
      </div>
      {isSelected && (
        <svg
          className="ml-auto size-4 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={3}
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4.5 12.75l6 6 9-13.5"
          />
        </svg>
      )}
    </button>
  );
}
