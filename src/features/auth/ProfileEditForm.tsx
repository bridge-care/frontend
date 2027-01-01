import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { ApiError } from '@/lib/apiClient';
import { parseWholeRupiah, wholeRupiahMessage } from '@/lib/rupiah';
import { updateMyProfile } from './api';
import { PatientProfileFields } from './PatientProfileFields';
import { ProviderCredentialSection } from './ProviderCredentialSection';
import type { MeProfileResponse, UpdateProfilePayload } from './types';

interface ProfileEditFormProps {
  profile: MeProfileResponse;
  onSaved: (updated: MeProfileResponse) => void;
}

export function ProfileEditForm({ profile, onSaved }: ProfileEditFormProps) {
  const isProvider = Boolean(profile.provider);
  const [fullName, setFullName] = useState(profile.full_name || '');
  const [phoneNumber, setPhoneNumber] = useState(profile.phone_number || '');
  const [patientFields, setPatientFields] = useState({
    dateOfBirth: profile.profile?.date_of_birth?.slice(0, 10) || '',
    gender: profile.profile?.gender || '',
    bloodType: profile.profile?.blood_type || '',
    addressLine: profile.profile?.address_line || '',
    allergies: profile.profile?.allergies || '',
    chronicConditions: profile.profile?.chronic_conditions || '',
    medicalNotes: profile.profile?.medical_notes || '',
    emergencyName: profile.profile?.emergency_contact_name || '',
    emergencyPhone: profile.profile?.emergency_contact_phone || '',
  });
  const [specialization, setSpecialization] = useState(
    profile.provider?.specialization || ''
  );
  const [hourlyRate, setHourlyRate] = useState(
    profile.provider?.hourly_rate ? String(profile.provider.hourly_rate) : ''
  );
  const [bio, setBio] = useState(profile.provider?.bio || '');
  const [strDocUrl, setStrDocUrl] = useState(profile.provider?.str_document_url || '');
  const [sipDocUrl, setSipDocUrl] = useState(profile.provider?.sip_document_url || '');
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [correlationId, setCorrelationId] = useState<string | undefined>();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    setCorrelationId(undefined);

    const payload: UpdateProfilePayload = {
      full_name: fullName.trim() || null,
      phone_number: phoneNumber.trim() || null,
    };

    if (isProvider) {
      const rate = parseWholeRupiah(hourlyRate);
      if (rate === null) {
        setErrorMsg(wholeRupiahMessage);
        return;
      }
      payload.specialization = specialization.trim() || null;
      payload.hourly_rate = rate;
      payload.bio = bio.trim() || null;
      payload.str_document_url = strDocUrl || null;
      payload.sip_document_url = sipDocUrl || null;
    } else {
      payload.date_of_birth = patientFields.dateOfBirth || null;
      payload.gender = (patientFields.gender as 'MALE' | 'FEMALE') || null;
      payload.address_line = patientFields.addressLine.trim() || null;
      payload.blood_type = patientFields.bloodType.trim() || null;
      payload.allergies = patientFields.allergies.trim() || null;
      payload.chronic_conditions = patientFields.chronicConditions.trim() || null;
      payload.medical_notes = patientFields.medicalNotes.trim() || null;
      payload.emergency_contact_name = patientFields.emergencyName.trim() || null;
      payload.emergency_contact_phone = patientFields.emergencyPhone.trim() || null;
    }

    setIsSaving(true);
    try {
      const updated = await updateMyProfile(payload);
      setSuccessMsg('Perubahan profil berhasil disimpan.');
      onSaved(updated);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        setCorrelationId(err.requestId);
      } else {
        setErrorMsg('Gagal menyimpan perubahan profil.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMsg && (
        <ErrorState
          title="Gagal Menyimpan Profil"
          description={errorMsg}
          requestId={correlationId}
        />
      )}

      {successMsg && (
        <div
          role="status"
          className="p-3 rounded-control bg-success-50 border border-success-200 text-success-800 text-xs flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-success-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Input
          id="profile-fullname"
          label="Nama Lengkap"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />
        <Input
          id="profile-phone"
          label="Nomor Telepon"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          required
        />
      </div>

      {!isProvider && profile.role === 'PATIENT' && (
        <PatientProfileFields
          {...patientFields}
          onChange={(field, value) =>
            setPatientFields((prev) => ({ ...prev, [field]: value }))
          }
        />
      )}

      {isProvider && profile.provider && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input
              id="profile-specialization"
              label="Spesialisasi Klinis"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
            />
            <Input
              id="profile-hourly-rate"
              inputMode="numeric"
              aria-required="true"
              label="Tarif per Jam (Rp)"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
            />
          </div>

          <Textarea
            id="profile-bio"
            label="Profil Singkat Praktik"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={2}
          />

          <ProviderCredentialSection
            provider={profile.provider}
            strDocUrl={strDocUrl}
            sipDocUrl={sipDocUrl}
            onStrUploaded={setStrDocUrl}
            onSipUploaded={setSipDocUrl}
          />
        </>
      )}

      <div className="pt-2 flex justify-end">
        <Button type="submit" variant="primary" isLoading={isSaving}>
          Simpan Perubahan Profil
        </Button>
      </div>
    </form>
  );
}
