import React, { useState, useEffect } from 'react';
import ClubDetail from './ClubDetail';
import { ActiveTabType } from '../types';

interface KomunitasProps {
  onNavClick?: (tab: ActiveTabType) => void;
  initialClubKeyword?: string;
}

export default function Komunitas({ onNavClick, initialClubKeyword }: KomunitasProps) {
  const [clubs, setClubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClub, setSelectedClub] = useState<any>(null);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_BACKEND_URL}/api/community-clubs`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setClubs(data);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!initialClubKeyword) {
      setSelectedClub(null);
      return;
    }
    if (clubs.length > 0) {
      const kw = initialClubKeyword.toLowerCase();
      const matched = clubs.find(c => String(c.name || '').toLowerCase().includes(kw));
      if (matched) setSelectedClub(matched);
    }
  }, [initialClubKeyword, clubs]);

  if (selectedClub) {
    return (
      <ClubDetail
        club={selectedClub}
        onBack={() => {
          setSelectedClub(null);
          if (initialClubKeyword && onNavClick) {
            onNavClick('KOMUNITAS');
          }
        }}
      />
    );
  }

  return (
    <div className="py-20 bg-gray-50 min-h-[70vh]">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <span className="px-3 py-1 bg-emerald-50 text-emerald-800 text-[11px] font-black uppercase tracking-wider rounded-full border border-emerald-200 inline-block mb-3">
            GAYA HIDUP SEHAT
          </span>
          <h2 className="text-3xl font-black text-[#0B4F4A] mb-4">Komunitas RS Yasmin</h2>
          <p className="text-gray-600 max-w-lg mx-auto text-sm leading-relaxed">
            Wadah edukasi dan saling bersosialisasi yang dirancang khusus untuk mendukung tumbuh kembang dan kesehatan keluarga Anda.
          </p>
        </div>

        {loading ? (
          <div className="text-center p-20 text-gray-400 font-bold">Memuat data komunitas...</div>
        ) : clubs.length === 0 ? (
          <div className="text-center p-12 bg-white rounded-3xl border border-gray-100 max-w-md mx-auto">
            <p className="text-gray-500 text-sm">Belum ada komunitas yang terdaftar.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {clubs.map((club) => (
              <div key={club.id} className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between text-left">
                <div>
                  <h3 className="text-xl font-bold text-[#0B4F4A] mb-3">{club.name}</h3>
                  <p className="text-sm text-gray-600 mb-6 line-clamp-3 leading-relaxed">{club.description}</p>
                </div>
                <button
                  onClick={() => setSelectedClub(club)}
                  className="w-full py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs rounded-xl transition-colors text-center cursor-pointer"
                >
                  Lihat Detail Komunitas →
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
