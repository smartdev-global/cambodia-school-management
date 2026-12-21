import { AdminLayoutProvider } from '@/context/AdminLayoutContext';

export default function AdminLayout({ children }) {
  return <AdminLayoutProvider>{children}</AdminLayoutProvider>;
}
