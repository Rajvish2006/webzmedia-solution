import { Outlet } from 'react-router-dom';
import { FloatingContact } from '../components/FloatingContact';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';

export function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F6FCF8] text-[#143B28]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <FloatingContact />
    </div>
  );
}
