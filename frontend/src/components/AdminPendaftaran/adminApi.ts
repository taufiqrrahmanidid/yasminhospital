import type { Pendaftaran, PendaftaranStatus } from './types';

const API_BASE = import.meta.env.VITE_BACKEND_URL + '/api';

// Auth via httpOnly cookie (credentials: 'include') — TIDAK ada token di localStorage.

// Ambil daftar antrean dari database
export async function fetchPendaftaranList(filter?: {
  status?: PendaftaranStatus | '';
  source?: string;
  date?: string;
  dailyWindow?: '06-21' | '';
}): Promise<Pendaftaran[]> {
  const params = new URLSearchParams();
  if (filter?.dailyWindow === '06-21') {
    params.set('dailyWindow', '06-21');
    if (filter.date) params.set('date', filter.date);
  }
  const qs = params.toString();
  const res = await fetch(`${API_BASE}/pendaftaran${qs ? `?${qs}` : ''}`, {
    credentials: 'include',
  });

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('Sesi berakhir (401). Silakan login kembali.');
    }
    throw new Error('Gagal mengambil data dari server lokal.');
  }
  const data: Pendaftaran[] = await res.json();

  return data.filter(item => {
    let match = true;
    if (filter?.status && item.status !== filter.status) match = false;
    if (filter?.source && item.source !== filter.source) match = false;
    return match;
  });
}

// Update status pendaftaran via REST API
export async function updateStatus(id: string, status: PendaftaranStatus, notes?: string): Promise<void> {
  const res = await fetch(`${API_BASE}/pendaftaran/${id}/status`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, notes }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.error || 'Gagal memperbarui status di server.');
  }
}

// Reschedule jadwal pasien (validasi jadwal dokter / Poli Umum di backend)
export async function reschedulePendaftaran(
  id: string,
  selectedDate: string,
  selectedTimeSlot: string
): Promise<Pendaftaran> {
  const res = await fetch(`${API_BASE}/admin/pendaftaran/${id}/reschedule`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ selectedDate, selectedTimeSlot }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Gagal mengubah jadwal pasien.');
  }
  return data.item;
}

// Monitoring & kontrol kuota / tutup buka pendaftaran dokter
export async function fetchDoctorsForQuota(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/doctors`, { credentials: 'include' });
  if (!res.ok) throw new Error('Gagal mengambil daftar dokter.');
  return res.json();
}

export async function updateDoctorQuota(
  doctorId: string,
  payload: { isClosed?: boolean; maxQuota?: number }
): Promise<any> {
  const res = await fetch(`${API_BASE}/admin/doctors/${doctorId}/quota`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Gagal memperbarui kuota dokter.');
  }
  return data.doctor;
}

// Kirim pesan manual ke WhatsApp pasien via Bot
export async function sendManualMessage(id: string, message: string): Promise<void> {
  const res = await fetch(`${API_BASE}/pendaftaran/${id}/notify`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  if (!res.ok) throw new Error('Gagal mengirim pesan via WhatsApp Bot.');
}
