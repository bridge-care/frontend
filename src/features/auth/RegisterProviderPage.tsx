import { useState, type FormEvent } from 'react';
import { parseWholeRupiah, wholeRupiahMessage } from '@/lib/rupiah';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { FileUpload } from '@/components/ui/FileUpload';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useProviderRegistration } from './useProviderRegistration';

interface RegisterProviderPageProps {
  onSuccess?: (hasUploadedSession: boolean) => void;
  onGoToProfile?: () => void;
  onSwitchToLogin?: () => void;
  onSwitchToPatient?: () => void;
}

const providerRoleOptions = [
  { value: 'DOCTOR', label: 'Dokter Umum / Spesialis' },
  { value: 'NURSE', label: 'Perawat Home Care' },
  { value: 'PHYSIOTHERAPIST', label: 'Fisioterapis Medis' },
];

export function RegisterProviderPage({
  onSuccess,
  onGoToProfile,
  onSwitchToLogin,
  onSwitchToPatient,
}: RegisterProviderPageProps) {
  const [role, setRole] = useState<'DOCTOR' | 'NURSE' | 'PHYSIOTHERAPIST'>('NURSE');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [strNumber, setStrNumber] = useState('');
  const [sipNumber, setSipNumber] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [hourlyRate, setHourlyRate] = useState('150000');
  const [rateError, setRateError] = useState('');
  const [bio, setBio] = useState('');
  const [strFile, setStrFile] = useState<File | null>(null);
  const [sipFile, setSipFile] = useState<File | null>(null);

  const {
    isSubmitting,
    errorMessage,
    correlationId,
    stageMessage,
    partialSessionCreated,
    submitRegistration,
    retryDocumentUpload,
  } = useProviderRegistration((hasUploadedSession) => {
    onSuccess?.(hasUploadedSession);
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const rate = parseWholeRupiah(hourlyRate);
    if (rate === null) {
      setRateError(wholeRupiahMessage);
      return;
    }
    await submitRegistration(
      {
        email: email.trim(),
        password,
        full_name: fullName.trim(),
        phone_number: phoneNumber.trim(),
        role,
        str_number: strNumber.trim(),
        sip_number: sipNumber.trim(),
        specialization: specialization.trim(),
        hourly_rate: rate,
        bio: bio.trim() || null,
      },
      strFile,
      sipFile
    );
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-surface-card border border-surface-border rounded-card shadow-sm">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-control bg-primary-600 text-white flex items-center justify-center">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold tracking-tight text-text-main">
            Registrasi Tenaga Medis
          </h2>
          <p className="text-xs text-text-muted">
            Lengkapi nomor STR, SIP, dan berkas pendukung untuk verifikasi admin
          </p>
        </div>
      </div>

      {errorMessage && (
        <ErrorState
          title="Kendala Pendaftaran Nakes"
          description={errorMessage}
          requestId={correlationId}
          onRetry={partialSessionCreated ? () => void retryDocumentUpload() : undefined}
          retryLabel="Coba Unggah Ulang"
          className="mb-4"
        />
      )}

      {partialSessionCreated && onGoToProfile && (
        <div className="mb-4 flex justify-end">
          <Button variant="outline" size="sm" onClick={onGoToProfile}>
            Lanjutkan Unggah di Halaman Profil
          </Button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Select
            id="provider-role"
            label="Profesi Medis"
            options={providerRoleOptions}
            value={role}
            onChange={(e) =>
              setRole(e.target.value as 'DOCTOR' | 'NURSE' | 'PHYSIOTHERAPIST')
            }
            required
          />
          <Input
            id="provider-specialization"
            label="Spesialisasi"
            placeholder="Perawatan Luka / Dokter Umum"
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            id="provider-fullname"
            label="Nama Lengkap & Gelar"
            placeholder="Ns. Ratna Sari, S.Kep"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <Input
            id="provider-phone"
            label="Nomor Telepon"
            placeholder="08123456789"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            id="provider-email"
            type="email"
            label="Alamat Email"
            placeholder="nakes@bridgecare.id"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            id="provider-password"
            type="password"
            label="Kata Sandi"
            placeholder="Minimal 8 karakter"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            id="provider-str"
            label="Nomor STR"
            placeholder="STR-001234"
            value={strNumber}
            onChange={(e) => setStrNumber(e.target.value)}
            required
          />
          <Input
            id="provider-sip"
            label="Nomor SIP"
            placeholder="SIP-005678"
            value={sipNumber}
            onChange={(e) => setSipNumber(e.target.value)}
            required
          />
          <Input
            id="provider-rate"
            inputMode="numeric"
            label="Tarif per Jam (Rp)"
            aria-required="true"
            aria-invalid={Boolean(rateError)}
            value={hourlyRate}
            error={rateError}
            onChange={(e) => {
              setHourlyRate(e.target.value);
              setRateError('');
            }}
          />
        </div>

        <Textarea
          id="provider-bio"
          label="Profil Singkat (Opsional)"
          placeholder="Pengalaman praktik klinis atau layanan unggulan"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={2}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-surface-border">
          <FileUpload
            label="Berkas STR Aktif"
            autoUpload={false}
            onFileSelect={(file) => setStrFile(file)}
            onClear={() => setStrFile(null)}
            disabled={isSubmitting}
          />
          <FileUpload
            label="Berkas SIP Aktif"
            autoUpload={false}
            onFileSelect={(file) => setSipFile(file)}
            onClear={() => setSipFile(null)}
            disabled={isSubmitting}
          />
        </div>

        {stageMessage && (
          <p className="text-xs text-primary-700 font-medium">{stageMessage}</p>
        )}

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          isLoading={isSubmitting}
        >
          Daftar Sebagai Tenaga Medis
        </Button>
      </form>

      <div className="mt-5 pt-4 border-t border-surface-border flex flex-wrap justify-between gap-2 text-xs">
        {onSwitchToLogin && (
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-primary-600 hover:underline font-medium"
          >
            Sudah punya akun? Masuk
          </button>
        )}
        {onSwitchToPatient && (
          <button
            type="button"
            onClick={onSwitchToPatient}
            className="text-text-muted hover:text-primary-600 hover:underline font-medium"
          >
            Daftar sebagai Pasien
          </button>
        )}
      </div>
    </div>
  );
}
export default RegisterProviderPage;
