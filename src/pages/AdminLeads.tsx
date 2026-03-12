import { useState, useEffect } from 'react';
import { Lock, Search, Mail, Phone, Calendar, ChevronDown, ChevronUp, Tag } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  skills: string[] | null;
  challenges: string;
  details: string | null;
  consented: boolean;
  wants_ebook: boolean;
  created_at: string;
}

function SkillBadge({ skill }: { skill: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-teal-50 text-teal-700 border border-teal-100">
      <Tag size={10} />
      {skill}
    </span>
  );
}

function LeadRow({ lead }: { lead: Lead }) {
  const [expanded, setExpanded] = useState(false);

  const date = new Date(lead.created_at).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="border border-gray-100 rounded-xl overflow-hidden bg-white shadow-sm">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-semibold text-gray-900 text-sm">{lead.name}</span>
            <a
              href={`mailto:${lead.email}`}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 text-xs text-teal-600 hover:text-teal-800 transition-colors"
            >
              <Mail size={12} />
              {lead.email}
            </a>
            {lead.phone && (
              <span className="flex items-center gap-1 text-xs text-gray-400">
                <Phone size={12} />
                {lead.phone}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {(lead.skills ?? []).map((s) => (
              <SkillBadge key={s} skill={s} />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="flex items-center gap-1.5 text-xs text-gray-400">
            <Calendar size={12} />
            {date}
          </span>
          {expanded ? (
            <ChevronUp size={16} className="text-gray-400" />
          ) : (
            <ChevronDown size={16} className="text-gray-400" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-gray-100 px-5 py-4 bg-gray-50 space-y-3">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Challenges</p>
            <p className="text-sm text-gray-700 leading-relaxed">{lead.challenges}</p>
          </div>
          {lead.details && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Additional Details</p>
              <p className="text-sm text-gray-700 leading-relaxed">{lead.details}</p>
            </div>
          )}
          <div className="flex items-center gap-2 pt-1 flex-wrap">
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${lead.consented ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
              {lead.consented ? 'Consented to contact' : 'No consent given'}
            </span>
            {lead.wants_ebook && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-100">
                Requested ebook &amp; tips
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminLeads() {
  const { isAdmin, loading } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filtered, setFiltered] = useState<Lead[]>([]);
  const [search, setSearch] = useState('');
  const [fetchLoading, setFetchLoading] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    setFetchLoading(true);
    supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        const rows = (data as Lead[]) ?? [];
        setLeads(rows);
        setFiltered(rows);
        setFetchLoading(false);
      });
  }, [isAdmin]);

  useEffect(() => {
    if (!search.trim()) {
      setFiltered(leads);
      return;
    }
    const q = search.toLowerCase();
    setFiltered(
      leads.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q) ||
          (l.phone ?? '').includes(q) ||
          l.challenges.toLowerCase().includes(q) ||
          (l.skills ?? []).some((s) => s.toLowerCase().includes(q))
      )
    );
  }, [search, leads]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center max-w-sm">
          <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <Lock size={24} className="text-gray-400" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Admin Access Required</h2>
          <p className="text-sm text-gray-500">You need admin privileges to view consultation leads.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-16 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-1">Consultation Leads</h1>
          <p className="text-gray-500 text-sm">
            {leads.length} {leads.length === 1 ? 'submission' : 'submissions'} received
          </p>
        </div>

        <div className="relative mb-6">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by name, email, skill, or challenge..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 shadow-sm"
          />
        </div>

        {fetchLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-400 text-sm">{search ? 'No leads match your search.' : 'No leads submitted yet.'}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((lead) => (
              <LeadRow key={lead.id} lead={lead} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
