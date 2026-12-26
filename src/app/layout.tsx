import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import Navbar from '@/components/layout/Navbar';
import CartDrawer from '@/components/cart/CartDrawer';
import Footer from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'PrintReve | Custom T-Shirts & Hoodies for Teams, Brands & Events',
  description:
    'Custom printed T-shirts and hoodies with transparent quantity-based pricing, multi-size ordering, direct artwork upload, and optional 3D customization.',
  icons: {
    icon: '/brand/printreve-logo.png',
    shortcut: '/brand/printreve-logo.png',
    apple: '/brand/printreve-logo.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="antialiased min-h-screen flex flex-col font-sans selection:bg-[#D97745] selection:text-white">
        <ThemeProvider>
          <AuthProvider>
            <CartProvider>
              <Navbar />
              <main className="flex-1">
                {children}
              </main>
              <CartDrawer />
              <Footer />
            </CartProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
