import { useState, type FormEvent } from 'react';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DatePicker } from '@/components/ui/DatePicker';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { ApiError } from '@/lib/apiClient';
import { registerPatient } from './api';

interface RegisterPatientPageProps {
  onSuccess?: () => void;
  onSwitchToLogin?: () => void;
  onSwitchToProvider?: () => void;
}

const genderOptions = [
  { value: 'MALE', label: 'Laki-laki' },
  { value: 'FEMALE', label: 'Perempuan' },
];

const bloodTypeOptions = [
  { value: 'A', label: 'A' },
  { value: 'B', label: 'B' },
  { value: 'AB', label: 'AB' },
  { value: 'O', label: 'O' },
];

export function RegisterPatientPage({
  onSuccess,
  onSwitchToLogin,
  onSwitchToProvider,
}: RegisterPatientPageProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [bloodType, setBloodType] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [allergies, setAllergies] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [correlationId, setCorrelationId] = useState<string | undefined>();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setCorrelationId(undefined);

    try {
      await registerPatient({
        email: email.trim(),
        password,
        full_name: fullName.trim(),
        phone_number: phoneNumber.trim(),
        date_of_birth: dateOfBirth || null,
        gender: gender ? (gender as 'MALE' | 'FEMALE') : null,
        blood_type: bloodType || null,
        address_line: addressLine.trim() || null,
        allergies: allergies.trim() || null,
        emergency_contact_name: emergencyContactName.trim() || null,
        emergency_contact_phone: emergencyContactPhone.trim() || null,
      });
      onSuccess?.();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setCorrelationId(err.requestId);
      } else {
        setErrorMessage('Gagal menyelesaikan pendaftaran pasien.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto p-6 bg-surface-card border border-surface-border rounded-card shadow-sm">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-control bg-primary-600 text-white flex items-center justify-center">
          <UserPlus className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold tracking-tight text-text-main">
            Registrasi Akun Pasien
          </h2>
          <p className="text-xs text-text-muted">
            Buat akun pasien untuk layanan home care, telekonsultasi, dan ambulans
          </p>
        </div>
      </div>

      {errorMessage && (
        <ErrorState
          title="Pendaftaran Gagal"
          description={errorMessage}
          requestId={correlationId}
          className="mb-4"
        />
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            id="patient-fullname"
            label="Nama Lengkap"
            placeholder="Budi Santoso"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <Input
            id="patient-phone"
            label="Nomor Telepon"
            placeholder="08123456789"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            id="patient-email"
            type="email"
            label="Alamat Email"
            placeholder="pasien@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            id="patient-password"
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
          <DatePicker
            id="patient-dob"
            label="Tanggal Lahir"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
          />
          <Select
            id="patient-gender"
            label="Jenis Kelamin"
            placeholder="Pilih"
            options={genderOptions}
            value={gender}
            onChange={(e) => setGender(e.target.value)}
          />
          <Select
            id="patient-blood"
            label="Golongan Darah"
            placeholder="Pilih"
            options={bloodTypeOptions}
            value={bloodType}
            onChange={(e) => setBloodType(e.target.value)}
          />
        </div>

        <Textarea
          id="patient-address"
          label="Alamat Rumah"
          placeholder="Alamat lengkap kunjungan home care"
          value={addressLine}
          onChange={(e) => setAddressLine(e.target.value)}
          rows={2}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            id="patient-emergency-name"
            label="Nama Kontak Darurat"
            placeholder="Keluarga terdekat"
            value={emergencyContactName}
            onChange={(e) => setEmergencyContactName(e.target.value)}
          />
          <Input
            id="patient-emergency-phone"
            label="Telepon Darurat"
            placeholder="0812..."
            value={emergencyContactPhone}
            onChange={(e) => setEmergencyContactPhone(e.target.value)}
          />
        </div>

        <Input
          id="patient-allergies"
          label="Riwayat Alergi (Opsional)"
          placeholder="Contoh: Penisilin, seafood"
          value={allergies}
          onChange={(e) => setAllergies(e.target.value)}
        />

        <Button type="submit" variant="primary" className="w-full" isLoading={isLoading}>
          Daftar Sebagai Pasien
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
        {onSwitchToProvider && (
          <button
            type="button"
            onClick={onSwitchToProvider}
            className="text-text-muted hover:text-primary-600 hover:underline font-medium"
          >
            Daftar sebagai Tenaga Medis
          </button>
        )}
      </div>
    </div>
  );
}
export default RegisterPatientPage;
