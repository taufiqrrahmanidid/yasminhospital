import React, { useState, useEffect } from 'react';
import type { Pendaftaran, PendaftaranStatus } from '../types';
import { STATUS_LABEL, SOURCE_LABEL } from '../types';
import StatusBadge from './StatusBadge';
import { updateStatus, sendManualMessage, reschedulePendaftaran, fetchDoctorsForQuota } from '../adminApi';
import {
  X,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  Check,
  Camera,
  ExternalLink,
  ShieldCheck,
  QrCode,
  CreditCard,
  FileText,
  Calendar,
  UserX
} from 'lucide-react';
import BarcodeCard from '../../BarcodeCard';

interface Props {
  item: Pendaftaran;
  onClose: () => void;
  onChanged: () => void;
}

export default function PendaftaranDetailDrawer({ item, onClose, onChanged }: Props) {
  const [savingStatus, setSavingStatus] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Reschedule state
  const [showReschedule, setShowReschedule] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState(item.selectedDate || '');
  const [rescheduleTimeSlot, setRescheduleTimeSlot] = useState(item.selectedTimeSlot || '');
  const [savingReschedule, setSavingReschedule] = useState(false);
  const [doctorHours, setDoctorHours] = useState<string[]>([]);

  const isPoliUmum = /\bpoli\s*umum\b|^umum$/i.test(item.selectedPoli || '');

  useEffect(() => {
    setRescheduleDate(item.selectedDate || '');
    setRescheduleTimeSlot(item.selectedTimeSlot || '');
  }, [item.id, item.selectedDate, item.selectedTimeSlot]);

  useEffect(() => {
    if (isPoliUmum) {
      setDoctorHours(['07:00 - 14:00', '14:00 - 21:00']);
      return;
    }
    if (!item.selectedDoctorId || item.selectedDoctorId === '-') return;
    fetchDoctorsForQuota()
      .then((docs) => {
        const doc = docs.find((d: any) => d.id === item.selectedDoctorId);
        if (doc?.schedule?.hours) {
          const parsed = String(doc.schedule.hours).split(',').map((s: string) => s.trim()).filter(Boolean);
          setDoctorHours(parsed);
        }
      })
      .catch(() => {});
  }, [isPoliUmum, item.selectedDoctorId]);

  // Kunci scroll halaman belakang saat drawer terbuka
  React.useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const handleStatusChange = async (status: PendaftaranStatus) => {
    setSavingStatus(true);
    setFeedback(null);
    try {
      const cancellationReason = status === 'dibatalkan' ? (message.trim() || undefined) : undefined;
      await updateStatus(item.id, status, cancellationReason);

      if (status === 'dibatalkan') {
        setFeedback('⚠️ Status diubah ke DIBATALKAN. Notifikasi alasan pembatalan otomatis dikirim ke WhatsApp pasien.');
      } else if (status === 'diverifikasi') {
        setFeedback('✅ Status diubah ke DIVERIFIKASI. Nomor antrean & kode booking diterbitkan.');
      } else if (status === 'selesai') {
        setFeedback('🩺 Status diubah ke SELESAI. Pesan ucapan lekas sembuh otomatis dikirim.');
      } else if (status === 'tidak_hadir') {
        setFeedback('🚫 Status ditandai TIDAK HADIR. Catatan absen pasien diperbarui (3x tidak hadir memblokir pendaftaran online selama 6 bulan).');
      } else {
        setFeedback(`Status berhasil diubah ke ${STATUS_LABEL[status]}.`);
      }

      onChanged();
    } catch (err: any) {
      setFeedback(err.message || 'Gagal mengubah status.');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleSaveReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleDate || !rescheduleTimeSlot) {
      setFeedback('Tanggal dan sesi jadwal baru wajib diisi.');
      return;
    }
    setSavingReschedule(true);
    setFeedback(null);
    try {
      await reschedulePendaftaran(item.id, rescheduleDate, rescheduleTimeSlot);
      setFeedback(`📅 Jadwal berhasil diubah ke ${rescheduleDate} (${rescheduleTimeSlot}).`);
      setShowReschedule(false);
      onChanged();
    } catch (err: any) {
      setFeedback(err.message || 'Gagal reschedule jadwal pasien.');
    } finally {
      setSavingReschedule(false);
    }
  };

  const handleSendMessage = async () => {
    if (!message.trim()) return;
    setSending(true);
    setFeedback(null);
    try {
      await sendManualMessage(item.id, message.trim());
      setFeedback('✅ Pesan khusus berhasil dikirimkan ke WhatsApp pasien via Bot!');
      setMessage('');
    } catch (err: any) {
      setFeedback(err.message || 'Gagal mengirim pesan.');
    } finally {
      setSending(false);
    }
  };

  // Fungsi Pengirim Struk & Kode Booking Resmi ke WA Pasien
  const handleSendOfficialBookingWA = async () => {
    const cleanPhone = String(item.phone).replace(/[^0-9]/g, '').replace(/^0/, '62');
    const kodeBooking = item.kodeBooking || '-';
    const noAntrian = item.antrian || '-';
    const dokter = item.selectedDoctorName || item.selectedDoctorId;
    const poli = item.selectedPoli || 'Poli Spesialis';
    const noRM = item.noIdentitas || item.nik || '-';

    const waText = `Halo Bapak/Ibu *${item.patientName}*, terima kasih telah melakukan pembayaran. Pendaftaran Anda di RS Yasmin Banyuwangi telah *DIVERIFIKASI*.

*BUKTI ANTREAN & KODE BOOKING SIMRS:*
No. RM      : *${noRM}*
Poli        : *${poli}*
Dokter      : *${dokter}*
Tanggal     : *${item.selectedDate}*
Sesi Jam    : *${item.selectedTimeSlot}*
Nomor Antri : *( ${noAntrian} )*

*KODE BOOKING CHECK-IN:*
👉 *${kodeBooking}*

Silakan buka Barcode Check-In Anda melalui Portal Pasien:
🔗 ${window.location.origin}/pasien

_Mohon hadir 1 jam sebelum jam praktek untuk konfirmasi check-in di loket / mesin antrean mandiri RS Yasmin._`;

    try {
      await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/pendaftaran/${item.id}/status`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ waConfirmationSent: true })
      });
      onChanged();
    } catch { }

    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(waText)}`;
    window.open(waUrl, '_blank');
  };

  const escapeHtml = (s: unknown) =>
    String(s ?? '').replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string)
    );

  // Fungsi Pembuka Gambar Skala Besar (Mendukung Bukti Transfer, KTP, Kartu Asuransi, Rujukan)
  const bukaGambarUkuranPenuh = (dataUri: string, docTitle = 'Dokumen Pasien') => {
    const newTab = window.open('', '_blank');
    if (!newTab) return;

    const safeName = escapeHtml(item.patientName || 'Pasien');
    const safeId = escapeHtml(item.id);
    const safeDocTitle = escapeHtml(docTitle);
    const safeImg = /^data:image\//i.test(String(dataUri))
      ? String(dataUri).replace(/"/g, '&quot;')
      : '';

    newTab.document.write(`
        <!DOCTYPE html>
        <html lang="id">
        <head>
          <meta charset="UTF-8">
          <title>${safeDocTitle} - ${safeName}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              background: #090d16;
              color: #f8fafc;
              font-family: -apple-system, sans-serif;
              min-height: 100vh;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              padding: 24px;
            }
            .header { margin-bottom: 16px; text-align: center; }
            .header h2 { font-size: 18px; font-weight: 700; color: #f1f5f9; }
            .header p { font-size: 12px; color: #94a3b8; margin-top: 4px; font-family: monospace; }
            .card {
              background: #1e293b;
              border: 1px solid #334155;
              border-radius: 20px;
              padding: 16px;
              box-shadow: 0 25px 50px rgba(0, 0, 0, 0.7);
              display: flex;
              align-items: center;
              justify-content: center;
              max-width: 90vw;
              max-height: 80vh;
            }
            img {
              width: auto;
              min-width: 480px;
              max-width: 85vw;
              max-height: 75vh;
              object-fit: contain;
              border-radius: 12px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>${safeDocTitle}: ${safeName}</h2>
            <p>ID Tiket: ${safeId} · RS Yasmin Banyuwangi</p>
          </div>
          <div class="card">
            <img src="${safeImg}" alt="${safeDocTitle}" />
          </div>
        </body>
        </html>
      `);
    newTab.document.close();
  };

  const buktiFoto = item.buktiTransferImage;
  const fotoKTP = item.fotoKTP;
  const fotoKartuAsuransi = item.fotoKartuAsuransi;
  const fotoRujukan = item.fotoRujukan;
  const noIdentitas = item.noIdentitas || item.nik;
  const noKartuAsuransi = item.noKartuAsuransi;
  const patientStatus = item.patientStatus;

  const isNonUmum = ['BPJS', 'Asuransi', 'Perusahaan'].includes(item.patientType);
  const labelKartuJaminan =
    item.patientType === 'BPJS'
      ? 'Kartu BPJS Kesehatan'
      : item.patientType === 'Asuransi'
        ? 'Kartu Asuransi'
        : item.patientType === 'Perusahaan'
          ? 'Kartu / Surat Jaminan Perusahaan'
          : 'Kartu Jaminan';

  const uploadedDocsCount = [
    fotoKTP,
    isNonUmum ? fotoKartuAsuransi : null,
    item.patientType === 'BPJS' ? fotoRujukan : null,
  ].filter(Boolean).length;

  return (
    <div className="fixed inset-0 z-[9999] overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Full-page modal */}
      <div className="relative max-w-6xl mx-auto px-4 py-6">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-divider">

          {/* Header (sticky) */}
          <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-divider px-6 py-4 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-bold text-xs bg-[#E6F4F1] text-[#0B4F4A] px-2.5 py-1 rounded-md border border-[#A7D7CD]">
                  {item.id}
                </span>
                <StatusBadge status={item.status} />
                <span className="text-xs text-gray-400 font-medium">via {SOURCE_LABEL[item.source]}</span>
              </div>
              <h2 className="text-2xl font-display font-extrabold text-headings mt-2">
                {item.patientName}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-2.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors cursor-pointer shrink-0"
              title="Tutup"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Body: 2 kolom */}
          <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* KOLOM KIRI */}
            <div className="space-y-5">

              {/* METODE PEMBAYARAN & BUKTI TRANSFER CARD */}
              {item.metodePembayaran === 'penjamin' || item.patientType !== 'Umum' ? (
                <div className="p-5 bg-teal-50 border border-teal-200 rounded-2xl shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-teal-900 uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-teal-600" />
                      Penjamin Medis ({item.patientType})
                    </span>
                    <span className="text-[10px] text-teal-800 font-extrabold bg-teal-200/50 border border-teal-300 px-2.5 py-0.5 rounded-full uppercase">
                      Biaya Rp 0
                    </span>
                  </div>
                  <p className="text-xs text-teal-800 leading-relaxed pt-1">
                    Pasien menggunakan jaminan <strong>{item.patientType}</strong>. Tidak ada tagihan transfer online — silakan verifikasi dokumen identitas &amp; kartu penjamin di bawah.
                  </p>
                </div>
              ) : item.metodePembayaran === 'bayar_di_loket' ? (
                <div className="p-5 bg-blue-50 border border-blue-200 rounded-2xl shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
                      <CreditCard className="h-4 w-4 text-blue-600" />
                      Metode Pembayaran
                    </span>
                    <span className="text-[10px] text-blue-800 font-extrabold bg-blue-200/50 border border-blue-300 px-2.5 py-0.5 rounded-full uppercase">
                      Bayar di Loket
                    </span>
                  </div>
                  <p className="text-xs text-blue-700 leading-relaxed pt-1">
                    Pasien ini akan melakukan pembayaran administrasi secara langsung (Tunai/Debit/QRIS) di Kasir / Loket Pendaftaran RS Yasmin saat kedatangan.
                  </p>
                </div>
              ) : (
                <div className="p-4 bg-gradient-to-b from-[#F8FAF9] to-white border border-[#CBD5E1] rounded-2xl shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0B4F4A] uppercase tracking-wider flex items-center gap-1.5">
                      <Camera className="h-4 w-4 text-emerald-600" />
                      Bukti Transfer Pasien
                    </span>
                    {buktiFoto ? (
                      <span className="text-[10px] text-emerald-800 font-extrabold bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full">
                        Foto Tersedia
                      </span>
                    ) : (
                      <span className="text-[10px] text-gray-500 font-medium bg-gray-100 px-2 py-0.5 rounded-full">
                        Belum Kirim Struk
                      </span>
                    )}
                  </div>

                  {buktiFoto ? (
                    <div className="space-y-2">
                      <div
                        onClick={() => bukaGambarUkuranPenuh(buktiFoto, 'Bukti Transfer')}
                        className="rounded-xl overflow-hidden border border-divider bg-slate-900 max-h-64 flex items-center justify-center cursor-zoom-in group relative shadow-inner"
                        title="Klik untuk membuka ukuran penuh di tab baru"
                      >
                        <img src={buktiFoto} alt="Bukti Transfer" className="w-full h-auto max-h-64 object-contain group-hover:scale-105 transition-transform duration-300" />
                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1.5">
                          <ExternalLink className="h-4 w-4" /><span>Buka Ukuran Penuh</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-gray-400 italic bg-white rounded-xl border border-dashed border-gray-300">
                      Pasien belum mengirimkan foto bukti transfer.
                    </div>
                  )}
                </div>
              )}

              {/* DOKUMEN PERSYARATAN PASIEN (KTP, KARTU JAMINAN, RUJUKAN) */}
              <div className="p-4 bg-gradient-to-b from-[#F8FAF9] to-white border border-[#CBD5E1] rounded-2xl shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0B4F4A] uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-emerald-600" />
                    Dokumen Identitas &amp; Jaminan
                  </span>
                  <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${uploadedDocsCount > 0
                    ? 'text-emerald-800 bg-emerald-100 border-emerald-300'
                    : 'text-gray-500 bg-gray-100 border-gray-200'
                    }`}>
                    {uploadedDocsCount} Lampiran
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* 1. Foto KTP / Identitas */}
                  <DocumentPreviewCard
                    title="Foto KTP / Identitas"
                    imageSrc={fotoKTP}
                    emptyText="Tidak ada foto KTP"
                    onOpenFull={() => fotoKTP && bukaGambarUkuranPenuh(fotoKTP, 'Foto KTP / Identitas')}
                  />

                  {/* 2. Foto Kartu BPJS / Asuransi / Perusahaan */}
                  {isNonUmum && (
                    <DocumentPreviewCard
                      title={labelKartuJaminan}
                      imageSrc={fotoKartuAsuransi}
                      emptyText={`Belum unggah ${labelKartuJaminan}`}
                      onOpenFull={() => fotoKartuAsuransi && bukaGambarUkuranPenuh(fotoKartuAsuransi, labelKartuJaminan)}
                    />
                  )}

                  {/* 3. Foto Surat Rujukan (Khusus BPJS) */}
                  {item.patientType === 'BPJS' && (
                    <div className="sm:col-span-2">
                      <DocumentPreviewCard
                        title="Surat Rujukan Faskes 1 / Kontrol"
                        imageSrc={fotoRujukan}
                        emptyText="Belum unggah Surat Rujukan"
                        onOpenFull={() => fotoRujukan && bukaGambarUkuranPenuh(fotoRujukan, 'Surat Rujukan BPJS')}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* DATA DETAIL PASIEN */}
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-xs space-y-2.5 text-xs">
                <Row label="Nomor WhatsApp" value={item.phone} mono />
                {patientStatus && <Row label="Status Pasien" value={`Pasien ${patientStatus}`} />}
                <Row label="Kategori Jaminan" value={item.patientType} />
                {noIdentitas && (
                  <Row
                    label={patientStatus === 'Lama' ? 'No. Rekam Medis / NIK' : 'NIK e-KTP'}
                    value={noIdentitas}
                    mono
                  />
                )}
                {noKartuAsuransi && (
                  <Row label="No. Kartu Jaminan" value={noKartuAsuransi} mono />
                )}

                <Row
                  label="Metode Bayar"
                  value={
                    item.metodePembayaran === 'penjamin' || item.patientType !== 'Umum'
                      ? `Ditanggung Penjamin (${item.patientType})`
                      : item.metodePembayaran === 'bayar_di_loket'
                        ? 'Loket RS'
                        : 'Transfer Bank'
                  }
                />

                <div className="flex justify-between gap-4 border-b border-gray-50 pb-1.5 last:border-b-0 last:pb-0 items-center">
                  <span className="text-gray-400 font-medium">Nominal Tagihan</span>
                  <span className="text-right font-black text-emerald-700 text-sm font-mono bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    {item.patientType !== 'Umum' || item.metodePembayaran === 'penjamin'
                      ? 'Rp 0 (Penjamin)'
                      : `Rp ${Number(item.nominalBiaya ?? 135000).toLocaleString('id-ID')}`}
                  </span>
                </div>
                {item.patientType === 'Umum' && item.metodePembayaran === 'transfer' && (
                  <Row label="Bank Tujuan" value={item.bankTujuan || 'Bank Transfer'} />
                )}

                <Row label="Poliklinik" value={item.selectedPoli || '-'} />
                <Row label="Dokter Tujuan" value={item.selectedDoctorName || item.selectedDoctorId} />
                <Row label="Jadwal Kunjungan" value={`${item.selectedDate} (${item.selectedTimeSlot})`} />
                {item.estimasiLayanan && <Row label="Estimasi Layanan" value={item.estimasiLayanan} />}
                {item.complaint && <Row label="Keluhan Medis" value={item.complaint} />}
                <Row label="Notifikasi WA" value={item.waConfirmationSent ? '✅ Sukses Terkirim' : '⏳ Belum / Menunggu'} />
              </div>

            </div>{/* END KOLOM KIRI */}

            {/* KOLOM KANAN */}
            <div className="space-y-5">

              {/* TAMPILAN STRUK & BARCODE SCANNER RESMI SIMRS */}
              {item.kodeBooking && (
                <div className="mb-6 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0B4F4A] uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <QrCode className="h-4 w-4 text-emerald-600" />
                      Struk Antrean &amp; Barcode Check-In
                    </span>
                    <span className="text-[10px] text-emerald-800 font-bold bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full">
                      Siap Cetak / Scan
                    </span>
                  </div>

                  <BarcodeCard
                    kodeBooking={item.kodeBooking}
                    nomorAntrean={item.antrian || undefined}
                    namaPasien={item.patientName}
                    noRM={item.noIdentitas || item.nik || undefined}
                    dokter={item.selectedDoctorName || item.selectedDoctorId}
                    poli={item.selectedPoli || 'Poli Spesialis'}
                    jadwal={item.selectedTimeSlot}
                    tanggal={item.selectedDate}
                    idTiket={item.id}
                    estimasiLayanan={item.estimasiLayanan || undefined}
                    metodePembayaran={item.metodePembayaran}
                  />

                  <button
                    type="button"
                    onClick={handleSendOfficialBookingWA}
                    className="w-full py-3 bg-[#25D366] hover:bg-emerald-600 text-white font-bold rounded-2xl text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-md active:scale-95"
                  >
                    <Send className="h-4 w-4" />
                    <span>Kirim Struk &amp; Kode Booking ke WA Pasien</span>
                  </button>
                </div>
              )}

              {/* STATUS ACTION BUTTONS */}
              {(() => {
                const isWaitingTransferProof =
                  item.patientType === 'Umum' &&
                  item.metodePembayaran === 'transfer' &&
                  !item.buktiTransferDikirim;
                return (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider font-mono">
                        Tindakan Status Pasien
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowReschedule((v) => !v)}
                        className="text-[11px] font-bold text-[#0B4F4A] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{showReschedule ? 'Tutup Reschedule' : 'Ubah Jadwal (Reschedule)'}</span>
                      </button>
                    </div>

                    {isWaitingTransferProof && (
                      <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-semibold text-amber-800">
                        Pasien Umum (Transfer) belum mengunggah bukti pembayaran. Verifikasi &amp; penerbitan nomor antrean terbuka setelah bukti bayar dikirim (maks. H-1).
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        disabled={savingStatus || item.status === 'diverifikasi' || isWaitingTransferProof}
                        onClick={() => handleStatusChange('diverifikasi')}
                        className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer shadow-xs ${item.status === 'diverifikasi' || isWaitingTransferProof
                          ? 'bg-emerald-500 text-white border-emerald-600 opacity-50 cursor-not-allowed'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 active:scale-95'
                          }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Verifikasi &amp; Jadwal</span>
                      </button>

                      <button
                        disabled={savingStatus || item.status === 'selesai'}
                        onClick={() => handleStatusChange('selesai')}
                        className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer shadow-xs ${item.status === 'selesai'
                          ? 'bg-blue-500 text-white border-blue-600 opacity-60 cursor-not-allowed'
                          : 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600 active:scale-95'
                          }`}
                      >
                        <Check className="h-4 w-4" />
                        <span>Selesai Berobat</span>
                      </button>

                      <button
                        disabled={savingStatus || item.status === 'tidak_hadir'}
                        onClick={() => handleStatusChange('tidak_hadir')}
                        className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer shadow-xs ${item.status === 'tidak_hadir'
                          ? 'bg-rose-700 text-white border-rose-800 opacity-60 cursor-not-allowed'
                          : 'bg-white hover:bg-rose-50 text-rose-700 border-rose-300 active:scale-95'
                          }`}
                      >
                        <UserX className="h-4 w-4" />
                        <span>Tidak Hadir</span>
                      </button>

                      <button
                        disabled={savingStatus || item.status === 'dibatalkan'}
                        onClick={() => handleStatusChange('dibatalkan')}
                        className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer shadow-xs ${item.status === 'dibatalkan'
                          ? 'bg-rose-500 text-white border-rose-600 opacity-60 cursor-not-allowed'
                          : 'bg-white hover:bg-rose-50 text-rose-600 border-rose-300 active:scale-95'
                          }`}
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Batalkan</span>
                      </button>

                      <button
                        disabled={savingStatus || item.status === 'baru'}
                        onClick={() => handleStatusChange('baru')}
                        className={`col-span-2 p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer shadow-xs ${item.status === 'baru'
                          ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                          : 'bg-white hover:bg-gray-50 text-gray-700 border-gray-300 active:scale-95'
                          }`}
                      >
                        <Clock className="h-4 w-4" />
                        <span>Kembalikan ke Status: Baru</span>
                      </button>
                    </div>

                    {showReschedule && (
                      <form onSubmit={handleSaveReschedule} className="p-4 bg-[#F8FAF9] border border-emerald-200 rounded-2xl space-y-3 mt-2 text-xs">
                        <div className="font-bold text-[#0B4F4A] flex items-center gap-1.5">
                          <Calendar className="h-4 w-4" />
                          <span>Reschedule Jadwal Kunjungan</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="text-[10px] font-bold text-gray-500 uppercase font-mono block mb-1">Tanggal Baru</label>
                            <input
                              type="date"
                              required
                              value={rescheduleDate}
                              onChange={(e) => setRescheduleDate(e.target.value)}
                              className="w-full p-2.5 bg-white border border-gray-300 rounded-xl font-mono font-bold text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-gray-500 uppercase font-mono block mb-1">Sesi Baru</label>
                            {doctorHours.length > 0 ? (
                              <select
                                required
                                value={rescheduleTimeSlot}
                                onChange={(e) => setRescheduleTimeSlot(e.target.value)}
                                className="w-full p-2.5 bg-white border border-gray-300 rounded-xl font-bold text-xs"
                              >
                                <option value="">-- Pilih Sesi --</option>
                                {doctorHours.map((slot) => (
                                  <option key={slot} value={slot}>{slot}</option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                required
                                value={rescheduleTimeSlot}
                                onChange={(e) => setRescheduleTimeSlot(e.target.value)}
                                placeholder="Contoh: 07:00 - 14:00"
                                className="w-full p-2.5 bg-white border border-gray-300 rounded-xl font-mono font-bold text-xs"
                              />
                            )}
                          </div>
                        </div>
                        <button
                          type="submit"
                          disabled={savingReschedule}
                          className="w-full py-2.5 bg-[#0B4F4A] hover:bg-[#0E625C] text-white font-bold rounded-xl text-xs cursor-pointer disabled:opacity-50"
                        >
                          {savingReschedule ? 'Menyimpan...' : 'Simpan Jadwal Baru'}
                        </button>
                      </form>
                    )}
                  </div>
                );
              })()}

              {/* FORM PESAN KUSTOM KE WHATSAPP DENGAN TEMPLATE INSTAN */}
              <div className="space-y-2.5 pt-2 border-t border-divider">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider font-mono">
                  Kirim Pesan WhatsApp / Alasan Batal
                </label>

                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setMessage('Mohon kirimkan foto bukti transfer yang lebih jelas dan terbaca.')}
                    className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition-colors cursor-pointer"
                  >
                    + Struk Buram
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessage('Mohon kirimkan ulang foto KTP / Kartu Jaminan / Surat Rujukan yang lebih jelas agar dapat kami verifikasi.')}
                    className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition-colors cursor-pointer"
                  >
                    + Dokumen Buram
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessage('Mohon maaf, kuota antrean dokter untuk hari ini sudah penuh. Silakan pilih tanggal besok.')}
                    className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition-colors cursor-pointer"
                  >
                    + Kuota Penuh
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessage('Mohon membawa Kartu BPJS & Rujukan faskes 1 asli saat check in di loket RS Yasmin.')}
                    className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition-colors cursor-pointer"
                  >
                    + Syarat BPJS
                  </button>
                </div>

                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  placeholder="Tulis pesan khusus atau alasan pembatalan pendaftaran di sini..."
                  className="w-full rounded-2xl border border-gray-300 px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0B4F4A] focus:border-transparent transition-all"
                />

                <button
                  onClick={handleSendMessage}
                  disabled={sending || !message.trim()}
                  className="w-full py-3 bg-[#0B4F4A] hover:bg-[#0E625C] text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-sm disabled:opacity-40 active:scale-95"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{sending ? 'Mengirim via Bot...' : 'Kirim Pesan ke WhatsApp Pasien'}</span>
                </button>
              </div>

              {/* FEEDBACK ALERT */}
              {feedback && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 animate-fade-in flex items-start space-x-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                  <span>{feedback}</span>
                </div>
              )}

            </div>{/* END KOLOM KANAN */}
          </div>{/* END grid */}

        </div>{/* END modal card */}
      </div>{/* END modal wrapper */}
    </div>
  );
}

function DocumentPreviewCard({
  title,
  imageSrc,
  emptyText,
  onOpenFull
}: {
  title: string;
  imageSrc?: string | null;
  emptyText: string;
  onOpenFull: () => void;
}) {
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-2.5 space-y-2 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-gray-700 truncate">{title}</span>
        {imageSrc ? (
          <span className="text-[9px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
            Ada
          </span>
        ) : (
          <span className="text-[9px] font-medium text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
            Kosong
          </span>
        )}
      </div>

      {imageSrc ? (
        <div
          onClick={onOpenFull}
          className="rounded-lg overflow-hidden border border-divider bg-slate-900 h-32 flex items-center justify-center cursor-zoom-in group relative"
          title="Klik untuk membuka ukuran penuh di tab baru"
        >
          <img
            src={imageSrc}
            alt={title}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[11px] font-bold gap-1">
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Perbesar</span>
          </div>
        </div>
      ) : (
        <div className="h-32 rounded-lg border border-dashed border-gray-300 bg-gray-50/60 flex items-center justify-center p-3 text-center">
          <span className="text-[11px] text-gray-400 italic">{emptyText}</span>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4 border-b border-gray-50 pb-1.5 last:border-b-0 last:pb-0">
      <span className="text-gray-400 font-medium">{label}</span>
      <span className={`text-right font-bold text-gray-800 ${mono ? 'font-mono text-[11px]' : ''}`}>
        {value}
      </span>
    </div>
  );
}