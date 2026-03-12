import { useState } from 'react';
import { ExternalLink, Globe, BookOpen, FileText, MapPin, ChevronDown } from 'lucide-react';

interface OfficialLink {
  title: string;
  description: string;
  url: string;
  icon: any;
  tag?: string;
}

const officialLinks: OfficialLink[] = [
  {
    title: 'IELTS Official Website',
    description: 'Test information, registration, sample questions, and preparation resources — run jointly by British Council, IDP, and Cambridge.',
    url: 'https://ielts.org',
    icon: Globe,
  },
  {
    title: 'IELTS Preparation Resources',
    description: 'Free practice papers, videos, apps, webinars, and tips from the official IELTS partners.',
    url: 'https://ielts.org/take-a-test/preparation-resources',
    icon: BookOpen,
  },
  {
    title: 'British Council – Free IELTS Practice Tests',
    description: 'Full practice tests for Listening, Reading, Writing, and Speaking — directly from British Council.',
    url: 'https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-english-practice-tests',
    icon: FileText,
  },
  {
    title: 'IDP IELTS – Prepare',
    description: 'Free videos, podcasts, practice tests, and masterclasses. Also book your test directly through IDP.',
    url: 'https://ielts.idp.com/prepare',
    icon: BookOpen,
  },
  {
    title: 'IDP IELTS India',
    description: 'Official IELTS booking, preparation materials, and upcoming test dates for India.',
    url: 'https://ieltsidpindia.com',
    icon: MapPin,
    tag: 'India',
  },
  {
    title: 'British Council IELTS China',
    description: 'Official booking, preparation guidance, and test centre information for mainland China.',
    url: 'https://www.britishcouncil.cn/en/exams/ielts',
    icon: MapPin,
    tag: 'China',
  },
  {
    title: 'IDP IELTS China',
    description: 'IELTS registration via IDP in available regions across mainland China.',
    url: 'https://sign.idpielts.cn',
    icon: MapPin,
    tag: 'China',
  },
  {
    title: 'China IELTS (British Council China)',
    description: 'Official IELTS portal for mainland China — test registration, preparation materials, and test centre locations.',
    url: 'https://www.chinaielts.org',
    icon: MapPin,
    tag: 'China',
  },
];

interface ResourcesProps {
  onNavigate?: (page: string) => void;
}

const practiceItems = [
  { name: 'Reading', id: 'reading' },
  { name: 'Writing', id: 'writing' },
  { name: 'Listening', id: 'listening' },
  { name: 'Speaking', id: 'speaking' },
];

export default function Resources({ onNavigate }: ResourcesProps) {
  const [showDropdown, setShowDropdown] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-16 px-4">
      <div className="max-w-3xl mx-auto">

        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-teal-100 dark:bg-teal-900/40 rounded-2xl mb-5">
            <Globe className="w-7 h-7 text-teal-600 dark:text-teal-400" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-3 tracking-tight">
            Official IELTS Resources & Booking
          </h1>
          <p className="text-base text-gray-500 dark:text-gray-400 max-w-xl mx-auto leading-relaxed">
            Trusted links from the official IELTS test administrators and publishers. No third-party sites or fluff — just the real thing for authentic preparation and registration.
          </p>
        </div>

        <div className="space-y-3">
          {officialLinks.map((link, idx) => {
            const Icon = link.icon;
            return (
              <a
                key={idx}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-4 bg-white dark:bg-gray-800 rounded-xl px-5 py-4 border border-gray-100 dark:border-gray-700 hover:border-teal-400 dark:hover:border-teal-500 hover:shadow-md transition-all group"
              >
                <div className="flex-shrink-0 mt-0.5 w-9 h-9 bg-teal-50 dark:bg-teal-900/30 rounded-lg flex items-center justify-center group-hover:bg-teal-100 dark:group-hover:bg-teal-900/60 transition-colors">
                  <Icon className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                      {link.title}
                    </span>
                    {link.tag && (
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
                        {link.tag}
                      </span>
                    )}
                    <ExternalLink className="w-3.5 h-3.5 text-gray-300 group-hover:text-teal-400 transition-colors ml-auto flex-shrink-0" />
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                    {link.description}
                  </p>
                </div>
              </a>
            );
          })}
        </div>

        <p className="mt-8 text-center text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
          These are the official partner sites for IELTS. Use them for registration, authentic practice tests, and official guidance.
        </p>

        <div className="mt-8 text-center">
          <div className="relative inline-block">
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm hover:shadow-md"
            >
              Start Free Practice
              <ChevronDown className="w-4 h-4" />
            </button>
            {showDropdown && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowDropdown(false)}
                />
                <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 bg-white dark:bg-gray-800 shadow-lg rounded-xl py-2 min-w-[160px] z-50 border border-gray-200 dark:border-gray-700">
                  {practiceItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setShowDropdown(false);
                        if (onNavigate) onNavigate(item.id);
                      }}
                      className="block w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-teal-50 dark:hover:bg-teal-900/30 hover:text-teal-700 dark:hover:text-teal-400 transition-colors"
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
