import React from 'react';
import { ArrowLeft, CheckCircle2, ShieldCheck, Heart, Sparkles, MessageSquare } from 'lucide-react';

interface ClubDetailProps {
  club: {
    id: string;
    name: string;
    description: string;
    content?: any;
  };
  onBack: () => void;
}

export default function ClubDetail({ club, onBack }: ClubDetailProps) {
  let contentObj: any = {};
  if (typeof club.content === 'string') {
    try {
      contentObj = JSON.parse(club.content);
    } catch {
      contentObj = { summary: club.content };
    }
  } else if (club.content && typeof club.content === 'object') {
    contentObj = club.content;
  }
  const benefits = Array.isArray(contentObj.benefits) && contentObj.benefits.length > 0
    ? contentObj.benefits
    : [
        'Akses informasi kesehatan terpercaya dari dokter spesialis',
        'Komunitas saling mendukung untuk hidup lebih sehat',
        'Edukasi dan konseling kesehatan berkala'
      ];

  return (
    <div className="py-12 bg-slate-50 min-h-[70vh] text-left">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        
        {/* Navigation Back */}
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-emerald-800 mb-6 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Komunitas
        </button>

        {/* Hero Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-100 shadow-sm relative overflow-hidden mb-8">
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <Heart className="h-48 w-48 text-[#0B4F4A]" />
          </div>

          <div className="relative z-10">
            <span className="px-3 py-1 bg-emerald-50 text-emerald-800 text-[11px] font-black uppercase tracking-wider rounded-full border border-emerald-200 inline-block mb-3">
              Komunitas RS Yasmin
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#0B4F4A] mb-4">
              {club.name}
            </h1>
            <p className="text-gray-600 text-sm sm:text-base leading-relaxed max-w-2xl">
              {club.description}
            </p>
            {contentObj.summary && (
              <p className="text-gray-600 text-sm leading-relaxed mt-3 max-w-2xl">
                {contentObj.summary}
              </p>
            )}
          </div>
        </div>

        {/* Benefits Section */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm mb-8">
          <h3 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            Manfaat &amp; Informasi Komunitas
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {benefits.map((benefit: string, idx: number) => (
              <div key={idx} className="flex items-start gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm text-gray-700 font-medium">{benefit}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Safe Call to Action */}
        <div className="bg-gradient-to-r from-[#0B4F4A] to-teal-800 rounded-3xl p-6 sm:p-8 text-white text-center shadow-md">
          <ShieldCheck className="h-10 w-10 text-emerald-300 mx-auto mb-3" />
          <h3 className="text-xl font-bold mb-2">Butuh Informasi Lebih Lanjut?</h3>
          <p className="text-xs sm:text-sm text-emerald-100 max-w-xl mx-auto mb-6">
            Hubungi tim Customer Service RS Yasmin untuk informasi seputar komunitas kesehatan kami.
          </p>
          <a
            href={`https://wa.me/6285259353001?text=${encodeURIComponent(`Halo RS Yasmin, saya ingin menanyakan informasi mengenai ${club.name}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 bg-white text-[#0B4F4A] font-bold text-xs sm:text-sm rounded-xl shadow-sm hover:bg-emerald-50 transition-all"
          >
            <MessageSquare className="h-4 w-4 text-emerald-600" />
            <span>Hubungi Customer Service</span>
          </a>
        </div>

      </div>
    </div>
  );
}
