import { QrAttendanceScannerClient } from '@/components/public/QrAttendanceScannerClient';

export const metadata = {
  title: 'QR Code Attendance Check-In',
  description: 'GPS-verified QR code attendance check-in for teachers and students.',
};

export default async function ScanAttendancePage({ searchParams }) {
  const sp = await searchParams;
  const branchId = typeof sp?.branch === 'string' ? sp.branch : '';
  const token = typeof sp?.token === 'string' ? sp.token : '';
  const defaultRole = sp?.role === 'student' || sp?.role === 'teacher' ? sp.role : '';

  return (
    <div className="min-h-[75vh] bg-slate-50 py-10 px-4">
      <QrAttendanceScannerClient branchId={branchId} token={token} defaultRole={defaultRole} />
    </div>
  );
}
