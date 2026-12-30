import React, { useState } from 'react';
import { BookOpen, Sparkles, RefreshCw } from 'lucide-react';
import { fetchVocabulary } from '../services/api';

export function VocabularyView() {
  const [words, setWords] = useState([
    {
      id: 'v1',
      weakWord: 'Worked on',
      strongAlternative: 'Architected and Spearheaded',
      example: 'Instead of "I worked on the microservice", use "I architected and spearheaded the microservice migration".',
      category: 'Leadership & Engineering',
    },
    {
      id: 'v2',
      weakWord: 'Fixed',
      strongAlternative: 'Diagnosed and Resolved',
      example: 'Instead of "I fixed the bug", use "I systematically diagnosed and resolved the memory leak".',
      category: 'Problem Solving',
    },
    {
      id: 'v3',
      weakWord: 'Helped',
      strongAlternative: 'Collaborated and Facilitated',
      example: 'Instead of "I helped the junior team", use "I facilitated code reviews and mentored junior engineers".',
      category: 'Teamwork',
    },
    {
      id: 'v4',
      weakWord: 'Made better',
      strongAlternative: 'Optimized and Streamlined',
      example: 'Instead of "I made query times better", use "I optimized index strategies and streamlined database execution".',
      category: 'Optimization',
    },
  ]);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-950 text-slate-100 p-6 sm:p-10 space-y-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <div className="flex items-center gap-2 text-cyan-400">
            <BookOpen className="w-5 h-5" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider">Vocabulary Upgrade Coach</span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">Executive Vocabulary Upgrades</h1>
          <p className="mt-1 text-sm text-slate-400">
            Replace passive or low-impact verbs in your interview answers with high-signal executive phrasing.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {words.map((item) => (
            <div key={item.id} className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4 hover:border-cyan-500/40 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase">{item.category}</span>
                <span className="text-[10px] font-mono font-bold text-cyan-400 bg-cyan-950 px-2.5 py-0.5 rounded-full border border-cyan-800">
                  Upgrade
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-rose-400 line-through font-mono">{item.weakWord}</span>
                  <span className="text-slate-500">→</span>
                  <span className="text-emerald-400 font-bold font-mono text-sm">{item.strongAlternative}</span>
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-xs text-slate-300 space-y-1">
                <span className="font-semibold text-cyan-400 block">Strong Example Phrase:</span>
                <p className="italic">{item.example}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default VocabularyView;
