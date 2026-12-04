export type PendaftaranSource = 'link_webapp' | 'website' | 'whatsapp_bot' | 'admin_manual';
export type PendaftaranStatus = 'baru' | 'diverifikasi' | 'dijadwalkan' | 'selesai' | 'dibatalkan' | 'tidak_hadir';
export type PatientType = 'BPJS' | 'Umum' | 'Asuransi' | 'Perusahaan';

export interface Pendaftaran {
  id: string;
  source: PendaftaranSource;
  status: PendaftaranStatus;
  createdAt: string | number;
  updatedAt: string | number;

  // Identitas & Jaminan Pasien
  patientName: string;
  phone: string;
  patientType: PatientType | string;
  patientStatus?: 'Baru' | 'Lama' | string;
  noIdentitas?: string | null;
  nik?: string | null;
  address?: string | null;
  noKartuAsuransi?: string | null;

  // Dokumen Lampiran (Base64 / URL)
  fotoKTP?: string | null;
  fotoKartuAsuransi?: string | null;
  fotoRujukan?: string | null;

  // Jadwal & Poliklinik
  selectedPoli?: string | null;
  serviceType?: string | null;
  selectedDoctorId: string;
  selectedDoctorName?: string | null;
  selectedDate: string;
  selectedTimeSlot: string;
  complaint?: string | null;

  // Pembayaran & Bukti Transfer
  metodePembayaran?: 'transfer' | 'bayar_di_loket' | 'penjamin' | string;
  bankTujuan?: string | null;
  nominalBiaya?: number;
  buktiTransferImage?: string | null;
  buktiTransferDikirim?: boolean;

  // Antrean & SIMRS
  kodeBooking?: string | null;
  antrian?: string | null;
  estimasiLayanan?: string | null;
  simrsPending?: boolean;

  // Notifikasi & Catatan Admin
  whatsappConsent?: boolean;
  waConfirmationSent?: boolean;
  adminNotes?: string | null;
  notes?: string | null;
}

export const STATUS_LABEL: Record<PendaftaranStatus, string> = {
  baru: 'Baru',
  diverifikasi: 'Diverifikasi',
  dijadwalkan: 'Dijadwalkan',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
  tidak_hadir: 'Tidak Hadir',
};

export const SOURCE_LABEL: Record<PendaftaranSource, string> = {
  link_webapp: 'Link Undangan',
  website: 'Website',
  whatsapp_bot: 'Bot WhatsApp',
  admin_manual: 'Input Admin',
};