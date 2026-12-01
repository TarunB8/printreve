import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import Navbar from '@/components/layout/Navbar';
import CartDrawer from '@/components/cart/CartDrawer';
import Footer from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'Printreve | Custom Apparel, 3D Studio & DTF Printing',
  description:
    'Custom Round Neck T-Shirts, Hoodies, and Caps. Design in our real-time 3D Custom Studio, order online with instant pricing, or request bulk quotes.',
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
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <body className="antialiased min-h-screen flex flex-col bg-[var(--page-bg)] text-[var(--ink-primary)] font-sans selection:bg-[var(--brand-accent)] selection:text-[var(--accent-fg)]">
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
