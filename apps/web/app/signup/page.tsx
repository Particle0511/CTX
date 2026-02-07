'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { saveAuth } from '@/lib/auth'; // ✅ Added Import

export default function SignupPage() {
  const router = useRouter();
  
  // --- FORM STATE ---
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // --- HANDLERS ---
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
     setFormData({ ...formData, [e.target.name]: e.target.value });
  }

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // 1. Client-side Validation
    if (formData.password !== formData.confirmPassword) {
        setError("Passwords do not match");
        setLoading(false);
        return;
    }

    try {
        // 2. Connect to Backend
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
        
        const res = await fetch(`${API_URL}/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: formData.fullName,
                email: formData.email,
                password: formData.password
            })
        });

        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || 'Signup failed');
        }

        // ✅ CRITICAL FIX: Capture access_token properly
        const token = data.access_token || data.token;

        if (token) {
            saveAuth(token, data.user);
            router.push('/dashboard');
        } else {
            // Fallback: If signup doesn't return token, send to login
            router.push('/login');
        }

    } catch (err: unknown) {
        console.error("Signup Error:", err);
        if (err instanceof Error) {
            setError(err.message);
        } else {
            setError("Something went wrong. Please try again.");
        }
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-black">
      
      {/* ---------------------------------------------------- */}
      {/* LEFT SIDE: HERO IMAGE WITH FADE                      */}
      {/* ---------------------------------------------------- */}
      <div className="relative hidden w-1/2 md:block">
        <Image
          src="/images/auth-signup.jpg" 
          alt="Sign Up Hero"
          fill
          className="object-cover object-center"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/20 to-black" />
      </div>

      {/* ---------------------------------------------------- */}
      {/* RIGHT SIDE: CARBON FIBER + STUDIO LIGHTING           */}
      {/* ---------------------------------------------------- */}
      <div className="relative flex w-full flex-col items-center justify-center px-8 md:w-1/2 overflow-hidden">
        
        <div 
          className="absolute inset-0 z-0 opacity-60"
          style={{ backgroundImage: "url('/images/carbon-fiber.png')", backgroundSize: 'cover' }}
        />

        <div className="absolute inset-0 z-0 bg-gradient-to-r from-black via-black/80 to-gray-900/20" />
        
        <div className="absolute right-[-10%] top-[-10%] bottom-[-10%] w-[40%] bg-white/5 blur-[100px] pointer-events-none rounded-full" />

        {/* CONTENT CONTAINER */}
        <div className="z-10 w-full max-w-md space-y-8 font-agency text-white">
          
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

          {/* Form */}
          <form className="space-y-6" onSubmit={handleSignup}>
            
            {/* Error Message Display */}
            {error && (
                <div className="bg-red-500/10 border border-red-500/50 text-red-500 text-sm px-4 py-2 rounded font-sans text-center">
                    {error}
                </div>
            )}

            {/* Full Name */}
            <div className="space-y-2">
              <label className="text-xl tracking-wide text-gray-200">Full Name</label>
              <input 
                name="fullName"
                type="text" 
                value={formData.fullName}
                onChange={handleInputChange}
                placeholder="Enter your Full Name here"
                className="w-full rounded-lg bg-[#1E1E1E]/90 px-4 py-3 text-lg text-white placeholder-gray-500 shadow-black shadow-lg outline-none ring-1 ring-white/10 focus:ring-brand-orange transition-all backdrop-blur-sm"
                required
              />
            </div>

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

            {/* Confirm Password */}
            <div className="space-y-2">
              <label className="text-xl tracking-wide text-gray-200">Confirm Password</label>
              <input 
                name="confirmPassword"
                type="password" 
                value={formData.confirmPassword}
                onChange={handleInputChange}
                placeholder="********"
                className="w-full rounded-lg bg-[#1E1E1E]/90 px-4 py-3 text-lg text-white placeholder-gray-500 shadow-black shadow-lg outline-none ring-1 ring-white/10 focus:ring-brand-orange transition-all backdrop-blur-sm"
                required
              />
            </div>

            {/* Sign Up Button */}
            <div className="pt-4 flex justify-center">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className={`w-48 bg-gradient-to-b from-[#FF9F43] to-[#FF8A00] py-3 text-2xl text-white shadow-lg rounded-full border-t border-white/20 hover:shadow-[0_0_20px_rgba(255,138,0,0.4)] transition-all uppercase tracking-widest ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                {loading ? '...' : 'SIGN UP'}
              </motion.button>
            </div>
          </form>

          {/* Footer Link */}
          <div className="text-center text-lg text-gray-400">
            Already have an account?{' '}
            <Link href="/login" className="text-brand-orange hover:text-orange-400 transition-colors">
              Login
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}