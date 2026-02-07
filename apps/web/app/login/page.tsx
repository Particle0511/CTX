'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { saveAuth } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();

  // --- FORM STATE ---
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // --- HANDLERS ---
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.message || 'Login failed');
      }

      // ✅ STRICT FIX: backend returns ONLY access_token
      const token: string | undefined = data?.access_token;

      if (!token || token === 'undefined') {
        throw new Error('Server response missing access token');
      }

      if (!data?.user) {
        throw new Error('Server response missing user object');
      }

      // ✅ Save auth (token + user)
      saveAuth(token, data.user);

      // ✅ Go to dashboard
      router.push('/dashboard');
    } catch (err: unknown) {
      console.error('Login Error:', err);
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Invalid credentials. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-black">
      {/* ---------------------------------------------------- */}
      {/* LEFT SIDE: HERO IMAGE (JORDAN)                       */}
      {/* ---------------------------------------------------- */}
      <div className="relative hidden w-1/2 md:block">
        <Image
          src="/images/auth-login.jpg"
          alt="Login Hero"
          fill
          className="object-cover object-center"
          priority
        />
        {/* FADE EFFECT */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/20 to-black" />
      </div>

      {/* ---------------------------------------------------- */}
      {/* RIGHT SIDE: CARBON FIBER + LIGHTING                  */}
      {/* ---------------------------------------------------- */}
      <div className="relative flex w-full flex-col items-center justify-center px-8 md:w-1/2 overflow-hidden">
        {/* 1. Carbon Fiber Base */}
        <div
          className="absolute inset-0 z-0 opacity-60"
          style={{ backgroundImage: "url('/images/carbon-fiber.png')", backgroundSize: 'cover' }}
        />

        {/* 2. Lighting Overlay */}
        <div className="absolute inset-0 z-0 bg-gradient-to-r from-black via-black/80 to-gray-900/20" />

        {/* 3. Studio Light Glow */}
        <div className="absolute right-[-10%] top-[-10%] bottom-[-10%] w-[40%] bg-white/5 blur-[100px] pointer-events-none rounded-full" />

        {/* CONTENT CONTAINER */}
        <div className="z-10 w-full max-w-md space-y-8 font-agency text-white">
          {/* Logo */}
          <div className="flex justify-center">
            <Link href="/">
              <Image
                src="/images/logo.png"
                alt="CTX Logo"
                width={100}
                height={100}
                className="w-24 object-contain drop-shadow-lg"
              />
            </Link>
          </div>

          {/* LOGIN FORM */}
          <form className="space-y-6" onSubmit={handleLogin}>
            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/50 text-red-500 text-sm px-4 py-2 rounded font-sans text-center">
                {error}
              </div>
            )}

            {/* Email */}
            <div className="space-y-2">
              <label className="text-xl tracking-wide text-gray-200">Email</label>
              <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="example@gmail.com"
                className="w-full rounded-lg bg-[#1E1E1E]/90 px-4 py-3 text-lg text-white placeholder-gray-500 shadow-black shadow-lg outline-none ring-1 ring-white/10 focus:ring-brand-orange transition-all backdrop-blur-sm"
                required
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label className="text-xl tracking-wide text-gray-200">Password</label>
              <input
                name="password"
                type="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="********"
                className="w-full rounded-lg bg-[#1E1E1E]/90 px-4 py-3 text-lg text-white placeholder-gray-500 shadow-black shadow-lg outline-none ring-1 ring-white/10 focus:ring-brand-orange transition-all backdrop-blur-sm"
                required
              />
            </div>

            {/* LOG IN BUTTON */}
            <div className="pt-4 flex justify-center">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className={`w-48 bg-gradient-to-b from-[#FF9F43] to-[#FF8A00] py-3 text-2xl text-white shadow-lg rounded-full border-t border-white/20 hover:shadow-[0_0_20px_rgba(255,138,0,0.4)] transition-all uppercase tracking-widest ${
                  loading ? 'opacity-70 cursor-not-allowed' : ''
                }`}
              >
                {loading ? '...' : 'LOG IN'}
              </motion.button>
            </div>
          </form>

          {/* Footer Link */}
          <div className="text-center text-lg text-gray-400">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="text-brand-orange hover:text-orange-400 transition-colors">
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
