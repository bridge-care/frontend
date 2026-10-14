import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { apiClient, ApiError } from '@/lib/apiClient';
import { UserPlus } from 'lucide-react';

interface RegisterPageProps {
  onSuccess?: () => void;
  onSwitchToLogin?: () => void;
}

export function RegisterPage({ onSuccess, onSwitchToLogin }: RegisterPageProps) {
  const [roleType, setRoleType] = useState<'PATIENT' | 'PROVIDER'>('PATIENT');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE'>('MALE');

  const [specialization, setSpecialization] = useState('Perawat Medis');
  const [strNumber, setStrNumber] = useState('');
  const [hourlyRate, setHourlyRate] = useState('150000');
  const [bio, setBio] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      if (roleType === 'PATIENT') {
        await apiClient('/v1/auth/register/patient', {
          method: 'POST',
          body: JSON.stringify({
            email,
            password,
            full_name: fullName,
            phone_number: phone,
            gender,
            date_of_birth: '1995-01-01',
            address: 'Jakarta, Indonesia',
          }),
        });
      } else {
        await apiClient('/v1/auth/register/provider', {
          method: 'POST',
          body: JSON.stringify({
            email,
            password,
            full_name: fullName,
            phone_number: phone,
            gender,
            specialization,
            str_number: strNumber,
            hourly_rate: parseFloat(hourlyRate) || 150000,
            bio: bio || 'Tenaga kesehatan profesional berlisensi.',
          }),
        });
      }

      setSuccessMessage('Pendaftaran berhasil. Silakan masuk menggunakan akun baru.');
      if (onSuccess) {
        setTimeout(onSuccess, 1500);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Gagal memproses pendaftaran akun.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto p-6 bg-surface-card border border-surface-border rounded-xl shadow-sm">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-primary-600 text-white flex items-center justify-center">
          <UserPlus className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold tracking-tight">Pendaftaran Akun Baru</h2>
          <p className="text-xs text-text-muted">
            Pilih tipe akun untuk bergabung ke Bridge Care
          </p>
        </div>
      </div>

      <div className="flex rounded-lg border border-surface-border p-1 mb-5 bg-surface-bg">
        <button
          type="button"
          onClick={() => setRoleType('PATIENT')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
            roleType === 'PATIENT'
              ? 'bg-primary-600 text-white'
              : 'text-text-muted hover:text-text-main'
          }`}
        >
          Akun Pasien
        </button>
        <button
          type="button"
          onClick={() => setRoleType('PROVIDER')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
            roleType === 'PROVIDER'
              ? 'bg-primary-600 text-white'
              : 'text-text-muted hover:text-text-main'
          }`}
        >
          Mitra Tenaga Medis (STR/SIP)
        </button>
      </div>

      {errorMessage && (
        <div className="mb-4 p-3 rounded-lg bg-danger-50 border border-danger-200 text-danger-700 text-sm">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          {successMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="reg-fullname"
          label="Nama Lengkap"
          placeholder="Nama sesuai identitas"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            id="reg-email"
            type="email"
            label="Email"
            placeholder="nama@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            id="reg-phone"
            label="Nomor WhatsApp"
            placeholder="081234567890"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </div>

        <Input
          id="reg-password"
          type="password"
          label="Kata Sandi"
          placeholder="Minimal 8 karakter"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <div className="space-y-1">
          <label className="text-xs font-semibold text-text-main">Jenis Kelamin</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="radio"
                name="gender"
                checked={gender === 'MALE'}
                onChange={() => setGender('MALE')}
              />
              Laki-laki
            </label>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="radio"
                name="gender"
                checked={gender === 'FEMALE'}
                onChange={() => setGender('FEMALE')}
              />
              Perempuan
            </label>
          </div>
        </div>

        {roleType === 'PROVIDER' && (
          <div className="p-4 rounded-lg bg-surface-bg border border-surface-border space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
              Data Kredensial Medis
            </h3>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-main">Spesialisasi</label>
              <select
                className="w-full text-xs px-3 py-2 rounded-control border border-surface-border bg-surface-card"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
              >
                <option value="Perawat Medis">Perawat Medis (Home Care)</option>
                <option value="Fisioterapis">Fisioterapis Klinis</option>
                <option value="Dokter Umum">Dokter Umum (Telekonsultasi)</option>
                <option value="Dokter Spesialis">Dokter Spesialis</option>
              </select>
            </div>

            <Input
              id="reg-str"
              label="Nomor STR / SIP"
              placeholder="Contoh: 12.34.5.6.7.89-1234567"
              value={strNumber}
              onChange={(e) => setStrNumber(e.target.value)}
              required
            />

            <Input
              id="reg-rate"
              type="number"
              label="Tarif Layanan per Jam (Rp)"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              required
            />

            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-main">
                Biografi Ringkas
              </label>
              <textarea
                className="w-full text-xs px-3 py-2 rounded-control border border-surface-border bg-surface-card"
                rows={2}
                placeholder="Pengalaman kerja dan sertifikasi..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>
          </div>
        )}

        <Button type="submit" variant="primary" className="w-full" isLoading={isLoading}>
          Daftarkan Akun
        </Button>
      </form>

      {onSwitchToLogin && (
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-xs text-primary-600 hover:underline font-medium"
          >
            Sudah memiliki akun? Masuk ke sini
          </button>
        </div>
      )}
    </div>
  );
}
export default RegisterPage;
