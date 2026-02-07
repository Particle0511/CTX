'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';

export default function LandingPage() {
  const router = useRouter();

  // ✅ Trading guard (ONLY for trading actions)
  const handleStartTrading = () => {
    const token = localStorage.getItem('token');

    if (token) {
      router.push('/dashboard'); // logged in -> full market
    } else {
      router.push('/login'); // guest -> must login to trade
    }
  };

  // ✅ Guest can still OPEN these pages (read-only mode UI will be handled inside those pages)
  const handleGuestOpen = (path: string) => {
    router.push(path);
  };

  return (
    <main className="relative w-full h-screen overflow-hidden bg-black text-white font-agency">
      {/* 1. BACKGROUND VIDEO LAYER */}
      <div className="absolute inset-0 z-0">
        <video autoPlay loop muted playsInline className="w-full h-full object-cover opacity-60">
          <source src="/videos/landing-bg.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/60" />
      </div>

      {/* 2. NAVIGATION BAR */}
      <nav className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between px-10 py-6 max-w-[1800px] mx-auto w-full">
        <div className="flex items-center">
          <Link href="/">
            <Image
              src="/images/logo.png"
              alt="CTX Logo"
              width={100}
              height={100}
              className="w-20 md:w-24 object-contain drop-shadow-xl hover:scale-105 transition-transform"
            />
          </Link>
        </div>

        {/* ✅ NAV LINKS (Guest can view these) */}
        <div className="hidden md:flex items-center gap-10">
          <button
            onClick={() => handleGuestOpen('/dashboard')}
            className="text-white font-agency text-xl tracking-widest hover:text-brand-orange transition-colors duration-200 uppercase drop-shadow-md"
          >
            MARKET
          </button>

          <button
            onClick={() => handleGuestOpen('/news')}
            className="text-white font-agency text-xl tracking-widest hover:text-brand-orange transition-colors duration-200 uppercase drop-shadow-md"
          >
            NEWS
          </button>

          <button
            onClick={() => handleGuestOpen('/rankings')}
            className="text-white font-agency text-xl tracking-widest hover:text-brand-orange transition-colors duration-200 uppercase drop-shadow-md"
          >
            RANKINGS
          </button>
        </div>

        {/* ✅ Login / Signup always visible */}
        <div className="flex items-center gap-6">
          <Link
            href="/login"
            className="text-white font-agency text-xl tracking-wide uppercase hover:text-gray-200 transition-colors"
          >
            LOGIN
          </Link>

          <Link
            href="/signup"
            className="bg-gradient-to-b from-[#FF9F43] to-[#FF8A00] text-white font-agency text-xl px-8 py-1.5 rounded-full uppercase tracking-wide shadow-lg border-t border-white/20 hover:shadow-orange-500/20 transition-all"
          >
            SIGN UP
          </Link>
        </div>
      </nav>

      {/* 3. HERO SECTION */}
      <div className="absolute bottom-12 left-0 right-0 z-10 flex flex-col items-center justify-center text-center px-4 w-full">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="flex flex-col items-center gap-5"
        >
          <h1 className="font-agency text-3xl md:text-5xl lg:text-6xl text-white uppercase tracking-wider leading-none text-outline whitespace-nowrap drop-shadow-2xl">
            TRADE THE GAME, OWN THE MOMENT.
          </h1>

          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <button
              onClick={handleStartTrading}
              className="bg-gradient-to-b from-[#FF9F43] to-[#FF8A00] text-white font-agency text-2xl px-10 py-2.5 rounded-full shadow-[0_4px_15px_rgba(0,0,0,0.5)] uppercase tracking-widest inline-block border-t border-white/20 hover:shadow-[0_0_20px_rgba(255,138,0,0.4)] transition-all cursor-pointer"
            >
              START TRADING
            </button>
          </motion.div>

          {/* ✅ Small guest hint (premium feel) */}
          <div className="text-gray-400 text-sm font-sans tracking-wide">
        
          </div>
        </motion.div>
      </div>
    </main>
  );
}
