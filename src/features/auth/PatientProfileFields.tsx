import { DatePicker } from '@/components/ui/DatePicker';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';

interface PatientProfileFieldsProps {
  dateOfBirth: string;
  gender: string;
  bloodType: string;
  addressLine: string;
  allergies: string;
  chronicConditions: string;
  medicalNotes: string;
  emergencyName: string;
  emergencyPhone: string;
  onChange: (field: string, value: string) => void;
}

const genderOptions = [
  { value: 'MALE', label: 'Laki-laki' },
  { value: 'FEMALE', label: 'Perempuan' },
];

export function PatientProfileFields(props: PatientProfileFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <DatePicker
          id="profile-dob"
          label="Tanggal Lahir"
          value={props.dateOfBirth}
          onChange={(e) => props.onChange('dateOfBirth', e.target.value)}
        />
        <Select
          id="profile-gender"
          label="Jenis Kelamin"
          placeholder="Pilih"
          options={genderOptions}
          value={props.gender}
          onChange={(e) => props.onChange('gender', e.target.value)}
        />
        <Input
          id="profile-blood"
          label="Golongan Darah"
          value={props.bloodType}
          onChange={(e) => props.onChange('bloodType', e.target.value)}
        />
      </div>

      <Textarea
        id="profile-address"
        label="Alamat Lengkap"
        value={props.addressLine}
        onChange={(e) => props.onChange('addressLine', e.target.value)}
        rows={2}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Input
          id="profile-allergies"
          label="Riwayat Alergi"
          value={props.allergies}
          onChange={(e) => props.onChange('allergies', e.target.value)}
        />
        <Input
          id="profile-chronic"
          label="Riwayat Penyakit Kronis"
          value={props.chronicConditions}
          onChange={(e) => props.onChange('chronicConditions', e.target.value)}
        />
      </div>

      <Textarea
        id="profile-medical-notes"
        label="Catatan Medis Tambahan"
        value={props.medicalNotes}
        onChange={(e) => props.onChange('medicalNotes', e.target.value)}
        rows={2}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Input
          id="profile-emergency-name"
          label="Nama Kontak Darurat"
          value={props.emergencyName}
          onChange={(e) => props.onChange('emergencyName', e.target.value)}
        />
        <Input
          id="profile-emergency-phone"
          label="Telepon Kontak Darurat"
          value={props.emergencyPhone}
          onChange={(e) => props.onChange('emergencyPhone', e.target.value)}
        />
      </div>
    </>
  );
}
